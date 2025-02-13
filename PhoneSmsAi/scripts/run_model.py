import argparse
import json
import sys
from transformers import AutoModelForCausalLM, AutoTokenizer

def load_model(model_path, model_type):
    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForCausalLM.from_pretrained(model_path)
    return model, tokenizer

def generate_response(model, tokenizer, prompt, max_tokens=100, temperature=0.7):
    inputs = tokenizer(prompt, return_tensors="pt")
    outputs = model.generate(
        inputs["input_ids"],
        max_length=max_tokens,
        temperature=temperature,
        do_sample=True
    )
    response = tokenizer.decode(outputs[0], skip_special_tokens=True)
    return response

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--model_path', required=True)
    parser.add_argument('--model_type', required=True)
    args = parser.parse_args()

    # Load the model
    model, tokenizer = load_model(args.model_path, args.model_type)
    
    # Process inputs
    for line in sys.stdin:
        try:
            data = json.loads(line)
            response = generate_response(
                model, 
                tokenizer, 
                data['prompt'],
                data.get('max_tokens', 100),
                data.get('temperature', 0.7)
            )
            print(json.dumps({'text': response}))
            sys.stdout.flush()
        except Exception as e:
            print(json.dumps({'error': str(e)}))
            sys.stdout.flush()

if __name__ == '__main__':
    main() 