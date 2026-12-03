"""Financial identities and deterministic examples. Prices and fees use decimal rates."""

from dataclasses import dataclass
from math import fsum, isfinite, prod, sqrt
from random import Random
from statistics import mean, stdev


def vector(values, *, positive=False):
    values = tuple(values)
    if not values or any(not isfinite(v) or v < 0 or (positive and v == 0) for v in values):
        raise ValueError("Invalid vector")
    return values


def capitalization(prices, shares, floats):
    prices, shares, floats = vector(prices, positive=True), vector(shares), vector(floats)
    if any(f > 1 for f in floats):
        raise ValueError("Free float must be at most one")
    return [p * q * f for p, q, f in zip(prices, shares, floats, strict=True)]


def weights(capitalizations):
    caps = vector(capitalizations)
    total = fsum(caps)
    if total == 0:
        raise ValueError("Total market capitalization must be positive")
    return [cap / total for cap in caps]


def area_radii(capitalizations, scale):
    vector([scale], positive=True)
    return [scale * sqrt(cap) for cap in vector(capitalizations)]


def allocations(value, target_weights, prices):
    vector([value])
    target_weights, prices = vector(target_weights), vector(prices, positive=True)
    if abs(fsum(target_weights) - 1) > 1e-10:
        raise ValueError("Target weights must sum to one")
    dollars = [value * w for w in target_weights]
    return dollars, [h / p for h, p in zip(dollars, prices, strict=True)]


def orders(target, holdings):
    return [new - old for new, old in zip(vector(target), vector(holdings), strict=True)]


def arbitrage(basket_per_share, etf_price, shares, fees=0, execution_costs=0, *, redeem=False):
    vector([basket_per_share, etf_price, shares], positive=True)
    vector([fees, execution_costs])
    if not isinstance(shares, int):
        raise ValueError("Creation units contain an integer number of shares")
    basket, etf = shares * basket_per_share, shares * etf_price
    spread = basket - etf if redeem else etf - basket
    return dict(basket=basket, etf=etf, gross=spread, net=spread - fees - execution_costs)


def secondary_transfer(seller, buyer, quantity, outstanding):
    if not 0 <= quantity <= seller or not 0 <= seller + buyer <= outstanding or buyer < 0:
        raise ValueError("Invalid exchange holdings")
    return seller - quantity, buyer + quantity, outstanding


def compound(principal, gross_return, fee, years):
    if (not all(isfinite(x) for x in (principal, gross_return, fee)) or principal < 0
            or gross_return <= -1 or not 0 <= fee < 1 or not isinstance(years, int) or years < 0):
        raise ValueError("Invalid compounding assumptions")
    return principal * ((1 + gross_return) * (1 - fee)) ** years


def tracking(fund, benchmark):
    differences = [x - y for x, y in zip(fund, benchmark, strict=True)]
    return dict(mean_gap=mean(differences), error=stdev(differences),
                difference=prod(1 + x for x in fund) - prod(1 + y for y in benchmark))


def dot(left, right):
    return fsum(x * y for x, y in zip(left, right, strict=True))


def covariance(observations):
    columns = list(zip(*observations, strict=True))
    centered = [[x - mean(column) for x in column] for column in columns]
    return [[dot(a, b) / (len(observations) - 1) for b in centered] for a in centered]


def objective(x, benchmark, cov, previous, penalty):
    d = [a - b for a, b in zip(x, benchmark, strict=True)]
    return dot(d, [dot(row, d) for row in cov]) + penalty * fsum(
        abs(a - b) for a, b in zip(x, previous, strict=True)
    )


def _proximal_weights(z, previous, cost):
    """Prox of turnover plus the simplex constraint, using its sum multiplier."""
    low, high = min(z) - cost - 1, max(z) + cost
    for _ in range(45):
        multiplier = (low + high) / 2
        x = []
        for value, old in zip(z, previous, strict=True):
            centered = value - multiplier - old
            shift = max(0, centered - cost) + min(0, centered + cost)
            x.append(max(0, old + shift))
        if fsum(x) > 1:
            low = multiplier
        else:
            high = multiplier
    return x


def optimize(benchmark, cov, subset, penalty=0.000002):
    """Fixed support. Proximal gradient with extrapolation and a Lipschitz bound."""
    n = len(benchmark)
    previous = weights(benchmark[i] for i in subset)
    step = 1 / max(2 * fsum(abs(cov[i][j]) for j in subset) for i in subset)
    fitted = previous[:]
    accelerated = fitted[:]
    momentum = 1.0
    for _ in range(240):
        difference = [-w for w in benchmark]
        for i, x in zip(subset, accelerated, strict=True):
            difference[i] += x
        z = [x - step * 2 * dot(cov[i], difference)
             for i, x in zip(subset, accelerated, strict=True)]
        next_fit = _proximal_weights(z, previous, penalty * step)
        next_momentum = (1 + sqrt(1 + 4 * momentum ** 2)) / 2
        factor = (momentum - 1) / next_momentum
        accelerated = [x + factor * (x - before)
                       for x, before in zip(next_fit, fitted, strict=True)]
        fitted, momentum = next_fit, next_momentum
    result, start = [0.0] * n, [0.0] * n
    for i, x, old in zip(subset, fitted, previous, strict=True):
        result[i], start[i] = x, old
    return result, start


def sampling_observations(seed, train_days=192, test_days=100):
    rng = Random(seed)
    sectors = 6
    universe = [dict(id=chr(65+i) if i < 5 else f"M{i+1:03}", sector=i % sectors,
                     cap=(40, 30, 20, 10, 10)[i] if i < 5 else rng.uniform(2, 28),
                     beta=rng.uniform(0.7, 1.3), risk=rng.uniform(0.003, 0.011))
                for i in range(108)]
    rows = []
    for _ in range(train_days + test_days):
        common = rng.gauss(0.00025, 0.009)
        factors = [rng.gauss(0, 0.007) for _ in range(sectors)]
        rows.append([asset["beta"] * common + factors[asset["sector"]] +
                     rng.gauss(0, asset["risk"]) for asset in universe])
    return universe, sectors, rows[:train_days], rows[train_days:]


def sampling(seed=721, representatives=3, penalty=0.000002):
    universe, sectors, train, held_out = sampling_observations(seed)
    return evaluate_sampling(universe, sectors, train, held_out, seed, representatives, penalty)


def evaluate_sampling(universe, sectors, train, held_out, seed, representatives, penalty):
    benchmark = weights(asset["cap"] for asset in universe)
    subset = sorted(i for sector in range(sectors) for i in sorted(
        (i for i, asset in enumerate(universe) if asset["sector"] == sector),
        key=lambda i: (-universe[i]["cap"], i))[:representatives])
    cov = covariance(train)
    fitted, previous = optimize(benchmark, cov, subset, penalty)
    fund, index = [], []
    for row in held_out:
        fund.append(dot(row, fitted))
        index.append(dot(row, benchmark))

    def wealth(returns):
        curve = [1.0]
        for r in returns:
            curve.append(curve[-1] * (1 + r))
        return curve

    return dict(seed=seed, sectors=sectors, representatives=representatives, universe=universe, subset=subset,
                weights=fitted, benchmark_weights=benchmark,
                previous=previous, penalty=penalty, train_days=len(train), test_days=len(held_out),
                benchmark_curve=wealth(index), sampled_curve=wealth(fund), benchmark_returns=index,
                sampled_returns=fund, covariance=cov, objective=objective(fitted, benchmark, cov, previous, penalty),
                initial_objective=objective(previous, benchmark, cov, previous, penalty), **tracking(fund, index))


@dataclass(frozen=True)
class Experiment:
    capitalization: tuple = (40, 30, 20, 10)
    depth: tuple = (4_000_000, 3_000_000, 2_000_000, 1_000_000)
    k: float = 0.45
    pulse: float = 100_000
    shock: float = 0.10
    steps: int = 24
    tolerance: float = 0.005
    ownership_label: int | None = None
    pressure_weights: tuple | None = None


def simulate(config):
    caps, depth = vector(config.capitalization, positive=True), vector(config.depth, positive=True)
    n = len(caps)
    if len(depth) != n or not 0 < config.k <= 1 or not isinstance(config.steps, int) or config.steps < 1:
        raise ValueError("Invalid adjustment experiment")
    if not isfinite(config.shock) or config.shock <= -1 or not isfinite(config.pulse):
        raise ValueError("Invalid shock or pulse")
    vector([config.tolerance], positive=True)
    if config.pressure_weights is not None:
        pressure = vector(config.pressure_weights)
        if len(pressure) != n or abs(fsum(pressure) - 1) > 1e-10:
            raise ValueError("Invalid pressure distribution")
    prices = [[1.0] * n]
    reference = [1 + config.shock, *([1.0] * (n - 1))]
    flow, impact = [], []
    for step in range(config.steps):
        p = prices[-1]
        w = config.pressure_weights or weights(m * value for m, value in zip(caps, p, strict=True))
        flow.append([share * config.pulse if step == 0 else 0 for share in w])
        impact.append([f / d for f, d in zip(flow[-1], depth, strict=True)])
        after = [price + config.k * (v - price) + change
                 for price, v, change in zip(p, reference, impact[-1], strict=True)]
        prices.append(list(vector(after, positive=True)))
    deviation = [[abs(price - mark) for price, mark in zip(p, reference, strict=True)] for p in prices]
    metrics = [dict(maximum=max(series), residual=series[-1],
                    first_within=next((i for i, x in enumerate(series) if x <= config.tolerance), None))
               for series in zip(*deviation, strict=True)]
    return dict(prices=prices, reference=reference, flow=flow, impact=impact,
                deviation=deviation, metrics=metrics)
