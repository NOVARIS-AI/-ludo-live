# Stage 7 — Opponent Intelligence

## Goal

Give each defending side a small match-local memory of the opponent's observed attacking choices. The system looks for recurring tendencies and changes defensive shape and bounded TeamBrain parameters in response.

## Research choices

- **Opponent modelling in multi-agent reinforcement learning:** research on soccer simulations supports modelling opponent behaviour as part of the decision process rather than assuming a fixed policy. A neural model is not necessary for this first runtime layer.
- **GenTac:** its research direction forecasts coordinated multi-player tactical movement conditioned on team and opponent context. Its public repository currently marks code, datasets and pretrained models as not yet released, so it is a research reference rather than a dependency.
- **Insane Soccer:** demonstrates a TypeScript football game with a separately trained PPO opponent. Its training environment and 1v1 game are not drop-in replacements for this 11v11 simulation.
- **Open Clutch XI:** remains our authoritative deterministic match engine. Stage 7 is integrated at its world-event boundary.

## What is observed

The model records opponent kicks and their origin channel:

- wide-channel activity;
- central-channel activity;
- direct clearances and long balls;
- through balls;
- shots and other attempts.

It uses bounded running averages and a confidence threshold. A tendency is not acted on until enough observations have been collected, reducing reactions to one unusual pass.

## Defensive responses

- Wide attacks: widen the defensive shape and make small pressing/interception adjustments.
- Central attacks: compact the shape and tighten marking distance.
- Direct balls and through balls: retreat the defensive line slightly and avoid an overly aggressive press.
- Frequent shots: compact the shape and tighten marking/interception behaviour.

The defending side is the side whose opponent is being observed, so the same model works for both teams. Tactical profiles are recalculated from their stable base values; adjustments do not accumulate without limit.

## Performance and limitations

- No LLM, cloud request, Python runtime, or external model is used during a match.
- Observation happens only when the upstream engine emits a kick event.
- The memory belongs to the current match and is reset with a new engine instance.
- This is interpretable heuristic opponent modelling, not a trained predictor. It currently observes kick type and origin, not full pass networks, player tracking histories, pressing triggers, or opponent substitutions.
- The upstream TeamBrain remains responsible for individual actions. AURORA changes its bounded team-level defensive parameters and formation offsets.

The next step is to improve coordination between teammates responding to the same threat, while retaining deterministic simulation and device-friendly performance.
