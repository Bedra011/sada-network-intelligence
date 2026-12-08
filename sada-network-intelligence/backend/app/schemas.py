from pydantic import BaseModel, Field


class LineStatsIn(BaseModel):
    throughput_mbps: float = Field(ge=0)
    latency_ms: float = Field(ge=0)
    failure_pct: float = Field(ge=0, le=100)
    rsrp_dbm: float = Field(ge=-140, le=-40)
    peak_failure_ratio: float = Field(ge=0, le=1)
    tower_load: float = Field(ge=0, le=1.5)
    device_age_years: float = Field(ge=0, le=20)
    cap_throttled: bool
    neighbors_degraded_pct: float = Field(ge=0, le=100)


class DiagnosisOut(BaseModel):
    cause: str
    cause_ar: str
    reason: str
