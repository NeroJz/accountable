"""Pipeline stages: their order, which are open, and their default probabilities."""

STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]
CLOSED_STAGES = ["won", "lost"]
PROBABILITY = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}
LABEL = {stage: stage.capitalize() for stage in STAGES}


def is_open(stage: str) -> bool:
    """Whether a stage is still open (not Won or Lost)."""
    return stage in OPEN_STAGES


def furthest_stage(current: str, new_stage: str) -> str:
    """The furthest open stage reached, after a move to new_stage. It never goes back."""
    if not is_open(new_stage):
        return current
    return max(current, new_stage, key=OPEN_STAGES.index)
