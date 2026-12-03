# Discussion questions and answers

## 1. What is the difference between an ETF and an index fund?

An ETF is a fund structure. Investors can trade its shares on an exchange during the day. An index fund is a fund that pursues a particular strategy, namely tracking an index. An ETF may track an index or use an active strategy. An index fund may also use a mutual fund structure.

## 2. How can an ETF track thousands of companies?

It can hold every constituent or choose a representative sample. In the sampling example we secured sector coverage first and then optimized the weights using how securities tend to move together. Real funds also consider execution costs, liquidity and cash. Sampling needs ongoing checks for tracking error.

## 3. Why do cap-weighted funds need no trade after an isolated price change?

If the fund’s share quantities are proportional to eligible index share counts, multiplying both by the same new stock prices produces identical weights. In the demonstration, A’s position grew by a hundred thousand dollars with the same shares. Rule changes, cash flows and other frictions can still require orders.

## 4. What is tracking error?

Measure the fund return minus the benchmark return each day, then calculate the standard deviation of those differences. A fund that trails by the same amount every day can have zero tracking error and still lose ground. The cumulative return gap is tracking difference. See appendix A.

## 5. Why does an ETF quote stay close to its asset value?

An economically attractive spread can reward traders who link the ETF and underlying markets. At a premium an AP can exchange a basket for new ETF shares and those shares can be sold. Redemption creates an incentive at a discount. Execution costs, market closures and financing can limit that activity.

## 6. Who are Authorized Participants?

They are institutions with agreements allowing them to exchange creation units directly with the fund. Market makers quote prices in the exchange market. A firm can perform both roles, and each role has different obligations and incentives.

## 7. Does each ETF purchase trigger buying of the underlying stocks?

Usually you can think of an exchange trade as an existing share changing owners. A separate creation issues additional fund shares. The AP may deliver existing securities, source them, or hedge. What matters for price impact is the effective pressure that reaches the underlying market.

## 8. Can passive investing reduce market efficiency?

It could affect incentives to research individual companies or shift the mix of trading. ETF quotes can also help reveal information and aggregate trades across securities. The net effect depends on where information arrives, who trades, and the market’s structure. Our k parameter isolates one mechanism.

## 9. Does passive investing automatically favor the largest companies?

In this cap-weighted example the largest company receives the most dollars in a proportional flow. Percentage price impact also depends on market depth. A received four times D’s dollars and had four times its depth, giving equal direct price impact in the model. Other index rules also produce different exposure patterns.

## 10. Can ETFs contribute to market volatility?

Yes, there are plausible channels and specific empirical findings. Ben-David and coauthors documented a volatility link in their study of underlying stocks, consistent with ETF-related trading transmitting liquidity shocks. Its magnitude and even the dominant channel can vary across assets, funds and periods.

## 11. What happens when ETF arbitrage is less effective?

Premiums or discounts may be wider or take longer to close. Traders may face expensive hedges, stale underlying prices, or limited balance sheet capacity. When the underlying market is illiquid or closed, the ETF price can sometimes reflect new information before the published basket valuation catches up.

## 12. Could a market consist entirely of passive investors?

The thought experiment creates a tension. Benchmark tracking uses market prices, and those prices need a process for incorporating new information. If research disappears, opportunities may arise to profit by doing it. That incentive helps explain why an ownership percentage alone cannot tell us where the limit lies.

## 13. What assumptions does the simulation make?

Four assets start at normalized price one. A gets a fixed reference shock, all assets may receive an effective basket pulse, and the price update applies a constant adjustment coefficient and depth. After one pulse, each price moves toward its fixed reference. Appendix F has the full update.

## 14. Does the simulation predict real markets?

Its purpose is to isolate how three inputs interact. The rates, flow and depth are hypothetical, and steps have no real-time units. It has no order book, strategic participants, calibration, or estimation of how the share of passive investors changes the response to news.

## 15. How does liquidity affect price impact?

A deep market can absorb more order pressure for a given price move. In the toy equation, halving depth doubles the direct flow impact for the same order. Real depth changes with time, other traders and the market’s response to the order itself.

## 16. Can artificial intelligence improve index replication?

Potential applications include estimating execution costs, repairing data feeds and detecting unusual trade outcomes. The core target-weight arithmetic is already straightforward. Any more complex method needs out-of-sample evaluation and careful operational checks, because an apparent improvement in training can disappear in live execution.

## 17. Is passive investing always better than active investing?

They solve different problems. An index strategy can provide systematic exposure at controlled cost. An active strategy can seek opportunities, manage particular risks, or adapt its exposures. Outcomes depend on the mandate, fees and execution. This talk studies the engineering and the interaction of the strategies.

## 18. What is the main engineering challenge at scale?

Keeping targets, data, holdings and records consistent while trading close to the benchmark. A change must be interpreted, checked, turned into feasible orders, executed and reconciled. A tiny stale input can propagate across many holdings. Robust data pipelines, order controls and reconciliation matter as much as the optimizer.
