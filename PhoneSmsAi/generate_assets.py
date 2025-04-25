import os
from PIL import Image, ImageDraw, ImageFont

# Constants
ASSETS_DIR = "assets"
PRIMARY_COLOR = "#8F0B0B"  # Dark red
WHITE = "#FFFFFF"
BLACK = "#000000"

# Ensure assets directory exists
os.makedirs(ASSETS_DIR, exist_ok=True)

def create_icon(size, filename, background_color=WHITE, icon_color=PRIMARY_COLOR):
    """Create an app icon with MessageSquareText icon from Lucide"""
    img = Image.new('RGBA', (size, size), background_color)
    draw = ImageDraw.Draw(img)
    
    # Calculate sizes (with proper proportions)
    padding = int(size * 0.2)
    icon_size = size - (padding * 2)
    stroke_width = max(3, int(size * 0.02))
    
    # Create the message square shape - this is a square with a "tail" at bottom-right
    # Main square coordinates
    x1, y1 = padding, padding
    x2, y2 = size - padding, size - padding
    
    # Draw the message square (speech bubble)
    points = [
        (x1, y1),  # Top-left
        (x2, y1),  # Top-right
        (x2, y2 - int(size * 0.15)),  # Right side above tail
        (x2, y2 - int(size * 0.15)),  # Start of tail top
        (x2 - int(size * 0.15), y2),  # Bottom of tail
        (x2 - int(size * 0.15), y2 - int(size * 0.05)),  # Start of tail bottom
        (x1, y2 - int(size * 0.05)),  # Bottom-left
        (x1, y1)   # Back to top-left
    ]
    
    # Draw the polygon outline
    draw.line(points, fill=icon_color, width=stroke_width, joint="curve")
    
    # Draw text lines inside (horizontal lines representing text)
    line_width = icon_size * 0.5
    line_height = max(2, int(size * 0.02))
    line_gap = int(icon_size * 0.15)
    
    line_x = (size - line_width) // 2
    first_line_y = (size // 2) - line_gap
    second_line_y = (size // 2)
    
    # Draw two text lines (better positioned to match Lucide icon)
    draw.rectangle([(line_x, first_line_y), (line_x + line_width, first_line_y + line_height)], fill=icon_color)
    draw.rectangle([(line_x, second_line_y), (line_x + line_width, second_line_y + line_height)], fill=icon_color)
    
    # Save the icon
    img.save(os.path.join(ASSETS_DIR, filename), 'PNG')
    print(f"Created {filename}")

def create_splash(width, height, filename):
    """Create a splash screen with logo and text matching the app"""
    img = Image.new('RGBA', (width, height), PRIMARY_COLOR)
    draw = ImageDraw.Draw(img)
    
    # Calculate sizes
    icon_size = min(width, height) // 6
    padding = icon_size // 5
    stroke_width = max(3, int(icon_size * 0.03))
    
    # Center everything
    center_x = width // 2
    center_y = height // 2
    
    # Calculate icon position (left of center)
    icon_x = center_x - icon_size - padding * 2
    icon_y = center_y - (icon_size // 2)
    
    # Draw the message square (similar to the icon function but with white color)
    # Main square coordinates
    x1, y1 = icon_x, icon_y
    x2, y2 = icon_x + icon_size, icon_y + icon_size
    
    # Draw the message square (speech bubble)
    points = [
        (x1, y1),  # Top-left
        (x2, y1),  # Top-right
        (x2, y2 - int(icon_size * 0.15)),  # Right side above tail
        (x2, y2 - int(icon_size * 0.15)),  # Start of tail top
        (x2 - int(icon_size * 0.15), y2),  # Bottom of tail
        (x2 - int(icon_size * 0.15), y2 - int(icon_size * 0.05)),  # Start of tail bottom
        (x1, y2 - int(icon_size * 0.05)),  # Bottom-left
        (x1, y1)   # Back to top-left
    ]
    
    # Draw the polygon outline
    draw.line(points, fill=WHITE, width=stroke_width, joint="curve")
    
    # Draw text lines inside
    line_width = icon_size * 0.5
    line_height = max(2, int(icon_size * 0.03))
    line_gap = int(icon_size * 0.15)
    
    line_x = icon_x + (icon_size - line_width) // 2
    first_line_y = icon_y + (icon_size // 2) - line_gap
    second_line_y = icon_y + (icon_size // 2)
    
    # Draw two text lines (better positioned to match Lucide icon)
    draw.rectangle([(line_x, first_line_y), (line_x + line_width, first_line_y + line_height)], fill=WHITE)
    draw.rectangle([(line_x, second_line_y), (line_x + line_width, second_line_y + line_height)], fill=WHITE)
    
    # Add text
    try:
        font_size = int(icon_size * 0.5)
        font = ImageFont.truetype("arial.ttf", font_size)
        bold_font = ImageFont.truetype("arialbd.ttf", font_size)
    except:
        # Use default font if Arial not available
        font = ImageFont.load_default()
        bold_font = font
        
    # Text position (right of icon)
    text_x = icon_x + icon_size + padding
    text_y = icon_y + (icon_size - font_size) // 2
    
    # Draw "Client" in white
    client_text = "Client"
    client_width = draw.textlength(client_text, font=font)
    draw.text((text_x, text_y), client_text, fill=WHITE, font=font)
    
    # Draw "Comm" in white with bold font to differentiate
    draw.text((text_x + client_width, text_y), "Comm", fill=WHITE, font=bold_font)
    
    # Save the splash screen
    img.save(os.path.join(ASSETS_DIR, filename), 'PNG')
    print(f"Created {filename}")

def main():
    """Generate all the required assets"""
    print("Generating ClientComm app assets...")
    
    # App Icon (1024x1024px)
    create_icon(1024, "icon.png")
    
    # Adaptive Icon (432x432px)
    create_icon(432, "adaptive-icon.png")
    
    # Favicon (64x64px)
    create_icon(64, "favicon.png")
    
    # Splash Screen (1242x2436px)
    create_splash(1242, 2436, "splash.png")
    
    print("Asset generation complete!")

if __name__ == "__main__":
    main()