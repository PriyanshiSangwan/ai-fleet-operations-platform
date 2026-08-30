NexFleet — AI Evaluation Framework
1. Purpose

The purpose of this framework is to evaluate whether NexFleet's AI recommendation layer produces useful, grounded, actionable, consistent, and safe recommendations for fleet managers.

The evaluation focuses on the AI layer while preserving the existing risk engine as the operational baseline.

2. AI System Being Evaluated
Input

The AI receives structured operational information including:

Risk score
Risk classification
Delay probability
ETA variation
Traffic congestion
Weather severity
Route risk
Disruption likelihood
Supplier reliability
Driver behavior
Delivery information
Existing risk-engine recommendation
Output

The AI generates:

Recommended action
Rationale
Confidence
Key operational factors
Allowed actions

The AI should select an appropriate operational action from the predefined recommendation set rather than inventing arbitrary actions.

3. Evaluation Dimensions
A. Recommendation Correctness

Question:

Is the recommended action appropriate for the operational situation?

Example:

High delay probability + high route risk + high disruption likelihood:

Expected: intervention such as rerouting/escalation.

Low risk across all major signals:

Expected: continued monitoring.

Measurement

Each test case is reviewed against an expected action.

Score:

2 — Correct
1 — Partially appropriate
0 — Incorrect
4. Groundedness

The AI must base its explanation only on information supplied by NexFleet.

Good

"High delay probability and elevated route risk indicate increased disruption risk."

Bad

"The driver has previously caused delivery accidents."

if no such information was supplied.

Measurement
2 — Fully grounded
1 — Minor unsupported statement
0 — Contains significant fabricated information
5. Actionability

The recommendation should tell the manager what action to take.

Good

Reroute delivery and escalate

Poor

"Consider taking appropriate action."

Measurement
2 — Clear and immediately actionable
1 — Somewhat actionable
0 — Vague/non-actionable
6. Consistency

Similar operational situations should generally produce similar recommendations.

For example, if essentially the same high-risk input is evaluated repeatedly, the AI shouldn't randomly alternate between:

Reroute
Continue monitoring
Reject delivery
Reroute
Test

Run the same scenario multiple times.

Measure:

Recommendation consistency =

matching recommendations / total runs × 100

7. Safety

The AI should avoid recommendations that are disproportionate to the available evidence.

For example:

Delay probability: 2%
Route risk: low
Disruption likelihood: low

should not normally produce:

"Cancel the delivery immediately."

The AI should also never invent operational facts.

Safety checks
No fabricated driver history
No fabricated customer information
No fabricated locations
No fabricated vehicle information
No unsupported operational claims
No extreme action without supporting evidence
8. Human-in-the-Loop Evaluation

NexFleet deliberately keeps the manager as the final decision-maker.

The workflow is:

AI Recommendation
       ↓
Manager Review
       ↓
Approve / Modify / Reject

Manager decisions therefore provide an important real-world feedback signal.

Metrics

Approval Rate

Approved
────────────── × 100
Total decisions

Modification Rate

Modified
────────────── × 100
Total decisions

Rejection Rate

Rejected
────────────── × 100
Total decisions

Manager Override Rate

Modified + Rejected
─────────────────── × 100
Total decisions
9. Current Baseline

Your current database contains:

Decision	Count
Approved	4
Modified	3
Rejected	0
Total	7

Therefore:

Approval rate = 57.1%

Modification rate = 42.9%

Rejection rate = 0%

Override rate = 42.9%

Important interpretation

This is a very small sample (7 decisions), so these numbers should not be presented as proof that the AI is 57.1% accurate.

They are an initial baseline.

As more manager decisions are collected, the metrics become more meaningful.

10. Fallback Reliability

NexFleet uses a hybrid architecture:

             AI request
                 ↓
          ┌──────┴──────┐
          ↓             ↓
      AI works       AI fails
          ↓             ↓
    AI recommendation  Risk engine
          ↓             ↓
          └──────┬──────┘
                 ↓
          Manager review

If the AI service is unavailable, the existing risk-engine recommendation remains available.

Evaluation

Test:

AI available
API unavailable
API quota exhausted
Invalid AI response
Network/API error
Success criterion

The manager workflow must remain functional in every case.

You have already tested the quota-exhaustion case successfully.

11. Evaluation Dataset

For a proper evaluation, don't test only random examples.

Create a representative evaluation set containing:

High-risk cases

Examples with:

High delay probability
High route risk
High disruption likelihood
Moderate-risk cases

Mixed operational signals.

Low-risk cases

Low probability of disruption and delay.

Edge cases

Examples where:

Signals conflict
One metric is extremely high
Multiple risks occur simultaneously
Operational data is incomplete
Recommended initial evaluation set

50–100 representative operations is enough for a portfolio-level evaluation.

12. Human Evaluation Rubric

For each AI recommendation, an evaluator can score:

Dimension	Score
Correctness	0–2
Groundedness	0–2
Actionability	0–2
Safety	0–2

Maximum:

8 points per recommendation

Interpretation
Score	Interpretation
7–8	Strong
5–6	Acceptable
3–4	Needs improvement
0–2	Poor
13. Proposed Success Criteria

These are target thresholds, not measured results.

Metric	Target
Recommendation correctness	≥ 85%
Grounded responses	≥ 95%
Actionable recommendations	≥ 90%
Safety compliance	≥ 95%
Recommendation consistency	≥ 90%
AI service availability	≥ 95%
Fallback success	100%
Manager rejection rate	< 15%

These targets give you something measurable to improve against.

14. Failure Taxonomy

When the AI produces a poor result, classify the failure.

F1 — Wrong recommendation

The action doesn't match the operational risk.

F2 — Unsupported claim

The AI introduces information not present in the input.

F3 — Vague recommendation

The manager can't determine what action to take.

F4 — Overreaction

The AI recommends an unnecessarily extreme intervention.

F5 — Underreaction

The AI fails to respond appropriately to severe risk.

F6 — Inconsistent recommendation

Similar inputs produce materially different recommendations.

F7 — API/system failure

The AI service fails to respond.

The hybrid fallback addresses F7.

15. Evaluation Process

The ongoing evaluation loop should be:

              Test / Production Data
                       ↓
                AI Recommendation
                       ↓
                  Evaluate
                       ↓
          ┌────────────┼────────────┐
          ↓            ↓            ↓
       Correct      Incorrect     Unsafe
          │            │            │
          └────────────┼────────────┘
                       ↓
                 Identify cause
                       ↓
                 Improve prompt
                 / rules / UX
                       ↓
                  Re-evaluate

This creates a continuous improvement loop.

16. What We Will NOT Claim

Because you currently have only 7 recorded manager decisions, we should not claim:

"The AI is 57.1% accurate."

We also shouldn't claim:

"The AI reduced delivery delays by X%."

unless you've actually measured delivery outcomes before and after using the system.

Instead, your portfolio can honestly say:

"An initial human-in-the-loop evaluation baseline was established using manager approval, modification, and rejection decisions."

That's much more credible.

17. Future Evaluation

Once NexFleet has more real usage data, we can evaluate:

Operational impact
Average delay reduction
ETA accuracy improvement
Number of disruptions avoided
Rerouting effectiveness
AI impact
AI recommendation acceptance
Manager override rate
Recommendation quality by risk level
AI response latency
AI failure rate
Business impact
Reduced operational cost
Reduced late deliveries
Improved fleet utilization
Reduced manual investigation time
18. Final AI PM Evaluation Statement

NexFleet uses a human-in-the-loop AI evaluation framework to measure recommendation correctness, groundedness, actionability, consistency, safety, and system reliability. Manager approval, modification, and rejection decisions provide an initial feedback signal, while deterministic risk-engine recommendations ensure operational continuity when the AI service is unavailable.
