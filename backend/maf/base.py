import time
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from pydantic import BaseModel, Field

class AgentResult(BaseModel):
    agent_id: str
    agent_name: str
    role: str
    icon: str
    color_theme: str # CSS color/badge identifier e.g. "emerald", "cyan", "violet", "amber"
    status: str = "completed" # "completed", "error", "skipped"
    latency_ms: int = 0
    thought_process: str
    output: Dict[str, Any] = Field(default_factory=dict)
    error_message: Optional[str] = None

class BaseAgent(ABC):
    def __init__(
        self, 
        agent_id: str, 
        agent_name: str, 
        role: str, 
        description: str,
        icon: str, 
        color_theme: str
    ):
        self.agent_id = agent_id
        self.agent_name = agent_name
        self.role = role
        self.description = description
        self.icon = icon
        self.color_theme = color_theme

    def get_metadata(self) -> Dict[str, Any]:
        return {
            "agent_id": self.agent_id,
            "agent_name": self.agent_name,
            "name": self.agent_name,
            "role": self.role,
            "description": self.description,
            "icon": self.icon,
            "color_theme": self.color_theme
        }

    async def execute(self, context: Dict[str, Any]) -> AgentResult:
        start_time = time.time()
        try:
            thought, output = await self.run(context)
            elapsed = int((time.time() - start_time) * 1000)
            return AgentResult(
                agent_id=self.agent_id,
                agent_name=self.agent_name,
                role=self.role,
                icon=self.icon,
                color_theme=self.color_theme,
                status="completed",
                latency_ms=elapsed,
                thought_process=thought,
                output=output
            )
        except Exception as e:
            elapsed = int((time.time() - start_time) * 1000)
            return AgentResult(
                agent_id=self.agent_id,
                agent_name=self.agent_name,
                role=self.role,
                icon=self.icon,
                color_theme=self.color_theme,
                status="error",
                latency_ms=elapsed,
                thought_process=f"Execution encountered an error: {str(e)}",
                output={},
                error_message=str(e)
            )

    @abstractmethod
    async def run(self, context: Dict[str, Any]) -> tuple[str, Dict[str, Any]]:
        """
        Execute agent logic given context.
        Returns:
            tuple of (thought_process: str, output: dict)
        """
        pass
