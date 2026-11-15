from pydantic import BaseModel, Field


class ConnectPatientRequest(BaseModel):
    connection_code: str = Field(min_length=4, max_length=32)
