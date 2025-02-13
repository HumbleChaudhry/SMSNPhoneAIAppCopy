from cog import BasePredictor, Input
from llama_cpp import Llama
import os

class Predictor(BasePredictor):
    def setup(self):
        model_path = os.path.join(os.getcwd(), "model", "deepseek.gguf")  # Adjust filename to match yours
        self.model = Llama(
            model_path=model_path,
            n_ctx=2048,  # Context window
            n_threads=4   # Adjust based on your CPU
        )

    def predict(self, 
        prompt: str = Input(description="Input prompt for the model"),
        max_length: int = Input(description="Maximum length of generated text", default=100),
        temperature: float = Input(description="Sampling temperature", default=0.7)
    ) -> str:
        output = self.model(
            prompt,
            max_tokens=max_length,
            temperature=temperature,
            stop=["</s>", "User:", "Assistant:"]  # Common stop tokens
        )
        return output['choices'][0]['text'] 