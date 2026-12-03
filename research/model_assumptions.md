# Model assumptions

## Investor examples

The Buy sequence depicts a fictional app and an exchange trade in an existing ETF share. The VOO illustration uses reported equity weights from the fund series’ September 30, 2026 Form N-PORT. The four selected positions sum to 25.2323% of net assets. Each tile’s area represents its weight. Dollar exposure multiplies that weight by the hypothetical investment. [Holdings data and sourcing](sources.md#holdings-snapshot)

In the diversification example, one portfolio invests $1,000 in A, and the other begins with $100 in each of ten companies. Only one selected price changes. At −50% for A, the portfolios finish at $500 and $950. At +50% for A, they finish at $1,500 and $1,050. This isolates company-specific exposure. The market decline is a separate example with $10,000, a −20% benchmark move and a hypothetical perfect tracker. Both finish at $8,000 and their plotted paths are identical by construction.

The hypothetical ownership slider in Explore changes capital composition only. The advanced simulation has its own independent controls. In the main presentation, ICI’s observed share of long-term fund assets and share of stock market capitalization have two distinct denominators. [ICI sources](sources.md)

## Index, portfolio and fund accounting

The fictional A–D securities start at prices 20, 15, 10 and 5 USD. Each has four arbitrary share-count units and a 0.5 investability factor, giving float-adjusted market values of 40, 30, 20 and 10 units. Market units are a relative scale. Portfolio values and AP examples are denominated in USD. The drawing scales each capitalization circle by its area. The $1 million fund is fully invested, frictionless and capable of fractional shares. A’s price increase holds index-eligible shares and fund quantities fixed. Replacement E has the same cap as D after resetting prices. Dividends, flows, expenses, tax, liquidity, compliance and settlement can require portfolio processing in practice.

An uncapped price index is often scaled by a divisor. Providers can adjust that divisor for specified composition or corporate changes to keep the level continuous. The toy deck computes weights directly from the market values, so the common divisor would cancel from the weight calculation. [S&P DJI methodology](https://www.spglobal.com/spdji/en/methodology/article/index-mathematics-methodology/)

The AP example assumes an in-kind exchange of a specified basket for 50,000 shares. Market and basket values are hypothetical contemporaneous values. NAV is ordinarily struck at a specified valuation point. A redemption can settle in securities, cash or a combination under fund rules. The two legs carry execution, financing and inventory risk. An existing-share trade affects counterparties’ balances and leaves aggregate fund shares fixed.

## Sampling

Seed 721 creates 108 assets across six sectors. Returns combine a common factor, independent sector factors and security-specific shocks. The training sample has 192 daily observations. The independent holdout has 100 generated observations following the training block. Net performance omits transaction costs and fees. The fixed candidate set is the three largest caps per sector. The starting portfolio renormalizes benchmark weights on that set. A convex optimizer minimizes sample tracking variance plus a scaled L1 difference from those starting weights. A proximal step solves the nonnegative sum-to-one constraint using a scalar multiplier. The fixed support was selected separately.

The graph shows compounded wealth from an initial value of one. Tracking difference is terminal fund return minus terminal benchmark return. Tracking error is the sample standard deviation of daily return differences and is unannualized. The fit minimizes the training objective. The held-out sample trails by about 1.62 percentage points, illustrating the trade-off rather than establishing superiority. Estimated covariances change with the sample and would need to be updated under live conditions.

Explore offers two, three or four representatives per sector. Each fit is precomputed by the same Python optimizer on the same training data and evaluated on the same held-out data. The turnover penalty stays fixed in those comparisons. The browser reports both the candidate count and the number of positive final weights. A regression test changes the held-out returns and checks that the fitted weights and training covariance are identical.

## Reduced-form experiment

All prices start at 1.00. The reference moves to 1.10 for A just before the first update, then stays fixed. Other reference values stay at 1.00. The pressure pulse is measured in underlying-equivalent USD per step. Initial float cap proxies are 40/30/20/10. Depth is USD per unit change in normalized price. Time is 24 arbitrary steps plus the initial state.

At each step, compute weights using the current prices times initial capitalization proxies. Allocate the pulse by those weights unless a counterfactual explicitly overrides pressure weights. For each asset, apply the information-response term and the pressure-to-depth ratio simultaneously using pre-update prices. Record the new prices and absolute deviations. Only the first step carries pressure in the main scenarios.

The tolerance is an absolute normalized price deviation of at most 0.005. Maximum includes the initial observation after the reference jump. First entry is a discrete step index. Residual is absolute deviation after step 24. A null first-entry step reports failure to enter within the horizon. Examine exact values in [model.json](../data/generated/model.json) and [simulation.csv](../data/generated/simulation.csv).

The stronger and weaker scenarios change k alone. Additional cases remove the pulse, halve D’s depth, triple pressure, use different pressure weights, change an ownership label without changing dynamics, or test a slower response that misses the tolerance. The ownership percentage is metadata. The experiment has fixed depths, exogenous reference values and no strategic agents, feedback on parameters, market-clearing order book, market calibration, or mapping from passive ownership to k.

The browser lab uses the same discrete update as the Python exporter. It reports the price, deviation, and separately the information and pressure contributions that produced that step. Step zero is the initialized price after the reference changes and before any price update. If an extreme pressure-and-depth combination would produce a nonpositive normalized price, the lab reports the domain error.

## Fees

Start at $10,000 and multiply annually by (1 + gross return) and then (1 − fee). The illustration assumes constant annual gross return of 8% and fees of 0.10% or 1.50% for 30 years. It excludes other charges, contributions, taxes, inflation and return variability. Whole-dollar rounding happens only for display.
