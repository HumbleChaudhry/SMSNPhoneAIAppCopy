from cog import BasePredictor, Input
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch
import os

class Predictor(BasePredictor):
    def setup(self):
        model_path = os.path.join(os.getcwd(), "model")
        self.tokenizer = AutoTokenizer.from_pretrained(model_path, trust_remote_code=True)
        self.model = AutoModelForCausalLM.from_pretrained(
            model_path,
            device_map="auto",
            trust_remote_code=True,
            use_safetensors=True
        )
        self.model.eval()

    def predict(self, 
        prompt: str = Input(description="Input prompt for the model"),
        max_length: int = Input(description="Maximum length of generated text", default=100),
        temperature: float = Input(description="Sampling temperature", default=0.7)
    ) -> str:
        inputs = self.tokenizer(prompt, return_tensors="pt").to(self.model.device)
        
        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_length=max_length,
                temperature=temperature,
                do_sample=True,
                pad_token_id=self.tokenizer.eos_token_id
            )
        
        return self.tokenizer.decode(outputs[0], skip_special_tokens=True) 