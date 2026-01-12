from gtts import gTTS
import moviepy
from moviepy import VideoFileClip, ImageClip, AudioFileClip, concatenate_videoclips
from PIL import Image, ImageDraw, ImageFont
import requests
import os
from datetime import datetime
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class VideoGenerator:
    """
    Simple slideshow video generator for news articles
    Creates videos with:
    - Title slide
    - Content slides with text
    - Background images from Unsplash
    - Audio narration using gTTS
    """
    
    def __init__(self):
        self.output_dir = "generated_videos"
        self.temp_dir = "temp_assets"
        
        # Create directories if they don't exist
        os.makedirs(self.output_dir, exist_ok=True)
        os.makedirs(self.temp_dir, exist_ok=True)
        
        # Unsplash API (free, no key needed)
        self.unsplash_url = "https://source.unsplash.com/1920x1080/?"
        
        logger.info("VideoGenerator initialized")
        self._cleanup_old_temp_files()
    
    def generate_video(self, article_data):
        """
        Generate video from article data
        
        Args:
            article_data (dict): {
                'title': str,
                'content': str,
                'summary': str,
                'category': str (optional),
                'sentiment': str (optional)
            }
        
        Returns:
            str: Path to generated video file
        """
        try:
            video_id = datetime.now().strftime("%Y%m%d_%H%M%S")
            logger.info(f"Starting video generation for ID: {video_id}")
            
            # 1. Generate audio narration
            logger.info("Generating audio narration...")
            audio_file = self._generate_audio(article_data, video_id)
            audio_clip = AudioFileClip(audio_file)
            audio_duration = audio_clip.duration
            
            # 2. Get background image based on title keywords
            logger.info("Fetching background image...")
            category = article_data.get('category', 'other')
            title = article_data.get('title', '')
            bg_image = self._get_background_image(category, title)
            
            # 3. Create title slide (3 seconds)
            logger.info("Creating title slide...")
            title_clip = self._create_title_slide(
                article_data['title'], 
                bg_image,
                duration=3
            )
            
            # 4. Create content slides (remaining time)
            logger.info("Creating content slides...")
            content_duration = max(audio_duration - 3, 5)  # At least 5 seconds
            content_clip = self._create_content_slide(
                article_data.get('summary', article_data['content'][:300]),
                bg_image,
                duration=content_duration
            )
            
            # 5. Combine video clips
            logger.info("Combining video clips...")
            video_clips = [title_clip, content_clip]
            final_video = concatenate_videoclips(video_clips, method="compose")
            
            # 6. Add audio (moviepy 2.2.1 uses audio attribute, not set_audio method)
            logger.info("Adding audio narration...")
            final_video.audio = audio_clip
            
            # 7. Save video
            video_filename = f"article_{video_id}.mp4"
            video_path = os.path.join(self.output_dir, video_filename)
            
            logger.info(f"Rendering video to {video_path}...")
            final_video.write_videofile(
                video_path,
                fps=24,
                codec='libx264',
                audio_codec='aac',
                temp_audiofile=f'{self.temp_dir}/temp-audio.m4a',
                remove_temp=True,
                logger=None  # Suppress moviepy logs
            )
            
            # Clean up
            audio_clip.close()
            final_video.close()
            
            # Clean up temp files for this video
            self._cleanup_temp_files_for_video(video_id)
            
            logger.info(f"Video generated successfully: {video_path}")
            return video_path
            
        except Exception as e:
            logger.error(f"Error generating video: {str(e)}")
            # Clean up on error
            self._cleanup_temp_files_for_video(video_id)
            raise
    
    def _generate_audio(self, article_data, video_id):
        """Generate audio narration using gTTS"""
        # Create narration script
        title = article_data['title']
        summary = article_data.get('summary', article_data['content'][:300])
        
        # Clean text for better speech
        script = f"{title}. {summary}"
        script = script.replace('\n', ' ').strip()
        
        # Generate speech
        tts = gTTS(text=script, lang='en', slow=False)
        audio_file = os.path.join(self.temp_dir, f"audio_{video_id}.mp3")
        tts.save(audio_file)
        
        logger.info(f"Audio generated: {audio_file}")
        return audio_file
    
    def _get_background_image(self, category, title=''):
        """Fetch relevant background image from Unsplash based on title keywords"""
        # Extract keywords from title for better image relevance
        keywords = self._extract_keywords(title, category)
        
        # Try with title keywords first
        img_url = f"{self.unsplash_url}{keywords}"
        logger.info(f"Searching for image with keywords: {keywords}")
        
        try:
            # Download image
            response = requests.get(img_url, timeout=10)
            response.raise_for_status()
            
            img_path = os.path.join(self.temp_dir, f"bg_{category}_{datetime.now().strftime('%Y%m%d%H%M%S')}.jpg")
            
            with open(img_path, 'wb') as f:
                f.write(response.content)
            
            logger.info(f"Background image downloaded: {img_path}")
            return img_path
            
        except Exception as e:
            logger.warning(f"Failed to fetch Unsplash image: {str(e)}, using gradient background")
            return self._create_default_background(category)
    
    def _extract_keywords(self, title, category):
        """Extract relevant keywords from title for image search"""
        if not title:
            # Fallback to category-based search
            search_terms = {
                'technology': 'technology,innovation,digital',
                'science': 'science,research,laboratory',
                'politics': 'government,politics,capitol',
                'business': 'business,finance,office',
                'health': 'health,medical,healthcare',
                'sports': 'sports,athlete,competition',
                'entertainment': 'entertainment,cinema,performance',
                'other': 'news,modern,abstract'
            }
            return search_terms.get(category, 'news,modern')
        
        # Common stop words to filter out
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 
                     'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'been', 'be',
                     'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
                     'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those'}
        
        # Split title into words and filter
        words = title.lower().replace(':', '').replace('?', '').replace('!', '').split()
        keywords = [word.strip('.,;"()[]{}') for word in words 
                   if len(word) > 3 and word.lower() not in stop_words]
        
        # Take first 2-3 meaningful keywords
        if keywords:
            selected = ','.join(keywords[:3])
            logger.info(f"Extracted keywords from title: {selected}")
            return selected
        
        # Fallback to category
        return self._extract_keywords('', category)
    
    def _create_default_background(self, category):
        """Create a vibrant gradient background with modern design"""
        # Category gradient colors (start, end)
        gradients = {
            'technology': [(0, 123, 255), (0, 212, 255)],
            'science': [(111, 66, 193), (147, 51, 234)],
            'politics': [(220, 53, 69), (239, 68, 68)],
            'business': [(16, 185, 129), (5, 150, 105)],
            'health': [(59, 130, 246), (37, 99, 235)],
            'sports': [(249, 115, 22), (234, 88, 12)],
            'entertainment': [(236, 72, 153), (219, 39, 119)],
            'other': [(99, 102, 241), (139, 92, 246)]
        }
        
        start_color, end_color = gradients.get(category, [(99, 102, 241), (139, 92, 246)])
        
        # Create gradient background
        img = Image.new('RGB', (1920, 1080))
        draw = ImageDraw.Draw(img)
        
        # Diagonal gradient
        for y in range(1080):
            # Calculate blend ratio
            ratio = y / 1080
            r = int(start_color[0] * (1 - ratio) + end_color[0] * ratio)
            g = int(start_color[1] * (1 - ratio) + end_color[1] * ratio)
            b = int(start_color[2] * (1 - ratio) + end_color[2] * ratio)
            draw.line([(0, y), (1920, y)], fill=(r, g, b))
        
        # Add geometric patterns for visual interest
        overlay = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0))
        overlay_draw = ImageDraw.Draw(overlay)
        
        # Add circles
        overlay_draw.ellipse([100, 100, 400, 400], fill=(255, 255, 255, 10))
        overlay_draw.ellipse([1500, 700, 1800, 1000], fill=(255, 255, 255, 15))
        overlay_draw.ellipse([800, -100, 1300, 400], fill=(0, 0, 0, 10))
        
        # Composite
        img = img.convert('RGBA')
        img = Image.alpha_composite(img, overlay)
        img = img.convert('RGB')
        
        img_path = os.path.join(self.temp_dir, f"default_bg_{category}.jpg")
        img.save(img_path, quality=95)
        
        return img_path
    
    def _create_title_slide(self, title, bg_image, duration=3):
        """Create engaging title slide with modern design"""
        # Load background
        img = Image.open(bg_image).convert('RGB')
        img = img.resize((1920, 1080))
        
        # Create semi-transparent overlay with gradient
        overlay = Image.new('RGBA', img.size, (0, 0, 0, 0))
        overlay_draw = ImageDraw.Draw(overlay)
        
        # Gradient overlay from bottom
        for y in range(1080):
            alpha = int(180 * (y / 1080))  # Stronger at bottom
            overlay_draw.line([(0, y), (1920, y)], fill=(0, 0, 0, alpha))
        
        img = img.convert('RGBA')
        img = Image.alpha_composite(img, overlay)
        img = img.convert('RGB')
        
        # Add decorative box for title
        draw = ImageDraw.Draw(img, 'RGBA')
        
        # Try to load fonts
        try:
            title_font = ImageFont.truetype("arialbd.ttf", 90)
            label_font = ImageFont.truetype("arial.ttf", 40)
        except:
            try:
                title_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 90)
                label_font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 40)
            except:
                title_font = ImageFont.load_default()
                label_font = ImageFont.load_default()
        
        # Add "BREAKING NEWS" or "FLASHFACT" label at top
        label_text = "⚡ FLASHFACT"
        label_bbox = draw.textbbox((0, 0), label_text, font=label_font)
        label_width = label_bbox[2] - label_bbox[0]
        label_x = (1920 - label_width) // 2
        
        # Draw accent bar
        draw.rectangle([label_x - 20, 120, label_x + label_width + 20, 180], 
                      fill=(255, 215, 0, 220))
        draw.text((label_x, 130), label_text, fill=(0, 0, 0), font=label_font)
        
        # Word wrap title
        max_chars = 35
        words = title.split()
        lines = []
        current_line = []
        
        for word in words:
            test_line = ' '.join(current_line + [word])
            if len(test_line) > max_chars:
                if current_line:
                    lines.append(' '.join(current_line))
                current_line = [word]
            else:
                current_line.append(word)
        
        if current_line:
            lines.append(' '.join(current_line))
        
        # Limit to 3 lines
        if len(lines) > 3:
            lines = lines[:3]
            lines[-1] += '...'
        
        # Draw title text with better positioning
        line_height = 110
        total_height = len(lines) * line_height
        y_start = (1080 - total_height) // 2 + 50
        
        for i, line in enumerate(lines):
            bbox = draw.textbbox((0, 0), line, font=title_font)
            text_width = bbox[2] - bbox[0]
            x = (1920 - text_width) // 2
            y = y_start + (i * line_height)
            
            # Draw strong shadow for better readability
            for offset in [(4, 4), (3, 3), (2, 2)]:
                draw.text((x + offset[0], y + offset[1]), line, fill=(0, 0, 0), font=title_font)
            # Draw text with slight outline effect
            draw.text((x, y), line, fill=(255, 255, 255), font=title_font)
        
        # Save slide
        title_img_path = os.path.join(self.temp_dir, f"title_slide_{datetime.now().strftime('%Y%m%d%H%M%S')}.png")
        img.save(title_img_path, quality=95)
        
        return ImageClip(title_img_path, duration=duration)
    
    def _create_content_slide(self, text, bg_image, duration=5):
        """Create engaging content slide with modern card design"""
        # Load background
        img = Image.open(bg_image).convert('RGB')
        img = img.resize((1920, 1080))
        
        # Create gradient overlay
        overlay = Image.new('RGBA', img.size, (0, 0, 0, 0))
        overlay_draw = ImageDraw.Draw(overlay)
        
        for y in range(1080):
            alpha = int(160 * (y / 1080))  
            overlay_draw.line([(0, y), (1920, y)], fill=(0, 0, 0, alpha))
        
        img = img.convert('RGBA')
        img = Image.alpha_composite(img, overlay)
        img = img.convert('RGB')
        
        # Create content card
        card = Image.new('RGBA', (1600, 800), (0, 0, 0, 0))
        card_draw = ImageDraw.Draw(card)
        
        # Draw rounded rectangle background for text (semi-transparent)
        card_draw.rounded_rectangle(
            [0, 0, 1600, 800],
            radius=30,
            fill=(0, 0, 0, 120)
        )
        
        # Add accent border
        card_draw.rounded_rectangle(
            [0, 0, 1600, 800],
            radius=30,
            outline=(255, 215, 0, 200),
            width=5
        )
        
        # Try to load font
        try:
            font = ImageFont.truetype("arial.ttf", 55)
        except:
            try:
                font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 55)
            except:
                font = ImageFont.load_default()
        
        # Word wrap content
        max_chars = 45
        words = text.split()
        lines = []
        current_line = []
        
        for word in words:
            test_line = ' '.join(current_line + [word])
            if len(test_line) > max_chars:
                if current_line:
                    lines.append(' '.join(current_line))
                current_line = [word]
            else:
                current_line.append(word)
        
        if current_line:
            lines.append(' '.join(current_line))
        
        # Limit to 8 lines
        if len(lines) > 8:
            lines = lines[:8]
            lines[-1] += '...'
        
        # Draw text on card with padding
        line_height = 80
        total_height = len(lines) * line_height
        y_start = (800 - total_height) // 2
        
        for i, line in enumerate(lines):
            bbox = card_draw.textbbox((0, 0), line, font=font)
            text_width = bbox[2] - bbox[0]
            x = (1600 - text_width) // 2
            y = y_start + (i * line_height)
            
            # Draw shadow
            card_draw.text((x + 3, y + 3), line, fill=(0, 0, 0, 255), font=font)
            # Draw text
            card_draw.text((x, y), line, fill=(255, 255, 255, 255), font=font)
        
        # Composite card onto background
        img = img.convert('RGBA')
        img.paste(card, (160, 140), card)
        img = img.convert('RGB')
        
        # Save slide
        content_img_path = os.path.join(self.temp_dir, f"content_slide_{datetime.now().strftime('%Y%m%d%H%M%S')}.png")
        img.save(content_img_path, quality=95)
        
        return ImageClip(content_img_path, duration=duration)
    
    def _cleanup_temp_files_for_video(self, video_id):
        """Clean up temporary files for a specific video"""
        try:
            import glob
            patterns = [
                f"{self.temp_dir}/audio_{video_id}.*",
                f"{self.temp_dir}/title_slide_*{video_id}*",
                f"{self.temp_dir}/content_slide_*{video_id}*"
            ]
            
            for pattern in patterns:
                for file in glob.glob(pattern):
                    try:
                        os.remove(file)
                        logger.debug(f"Cleaned up temp file: {file}")
                    except Exception as e:
                        logger.warning(f"Failed to remove {file}: {str(e)}")
        except Exception as e:
            logger.warning(f"Cleanup error: {str(e)}")
    
    def _cleanup_old_temp_files(self):
        """Clean up all old temporary files on startup"""
        try:
            import glob
            import time
            
            current_time = time.time()
            cutoff_time = current_time - (24 * 60 * 60)  # 24 hours ago
            
            for file in glob.glob(f"{self.temp_dir}/*"):
                try:
                    if os.path.isfile(file):
                        file_time = os.path.getmtime(file)
                        if file_time < cutoff_time:
                            os.remove(file)
                            logger.info(f"Cleaned up old temp file: {file}")
                except Exception as e:
                    logger.warning(f"Failed to remove old file {file}: {str(e)}")
                    
        except Exception as e:
            logger.warning(f"Old file cleanup error: {str(e)}")

# Test function
if __name__ == "__main__":
    generator = VideoGenerator()
    
    test_article = {
        'title': 'Breakthrough in Climate Change Research',
        'content': 'Scientists have developed revolutionary carbon capture technology.',
        'summary': 'Scientists developed revolutionary carbon capture technology that transforms our fight against climate change. This innovation shows remarkable success in tests.',
        'category': 'science',
        'sentiment': 'positive'
    }
    
    try:
        video_path = generator.generate_video(test_article)
        print(f"✅ Test video generated successfully: {video_path}")
    except Exception as e:
        print(f"❌ Test failed: {str(e)}")

