require('dotenv').config();
const mongoose = require('mongoose');
const News = require('./models/News');
const fs = require('fs');
const path = require('path');

async function fixVideoUrls() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all video files in generated_videos folder
    const videosDir = path.join(__dirname, 'generated_videos');
    const videoFiles = fs.existsSync(videosDir) 
      ? fs.readdirSync(videosDir).filter(f => f.endsWith('.mp4'))
      : [];
    
    console.log(`\n📹 Found ${videoFiles.length} video files:`);
    videoFiles.forEach(file => console.log(`   - ${file}`));

    // Get all articles
    const articles = await News.find({ isDeleted: false });
    console.log(`\n📰 Found ${articles.length} articles in database`);

    let fixedCount = 0;
    let assignedCount = 0;

    // Fix incorrect videoUrl formats
    for (const article of articles) {
      if (article.videoUrl) {
        // If videoUrl contains full URL, convert to relative path
        if (article.videoUrl.includes('http://') || article.videoUrl.includes('https://')) {
          const filename = article.videoUrl.split('/').pop();
          article.videoUrl = `/videos/${filename}`;
          await article.save();
          console.log(`🔧 Fixed: ${article.title.substring(0, 50)}... -> ${article.videoUrl}`);
          fixedCount++;
        }
      } else if (videoFiles.length > 0) {
        // Assign a video to articles without one (round-robin)
        const videoIndex = assignedCount % videoFiles.length;
        article.videoUrl = `/videos/${videoFiles[videoIndex]}`;
        await article.save();
        console.log(`➕ Assigned: ${article.title.substring(0, 50)}... -> ${article.videoUrl}`);
        assignedCount++;
      }
    }

    console.log(`\n✅ Fixed ${fixedCount} incorrect video URLs`);
    console.log(`✅ Assigned videos to ${assignedCount} articles without videos`);

    // Display summary
    const articlesWithVideos = await News.find({ 
      isDeleted: false, 
      videoUrl: { $exists: true, $ne: null } 
    });
    
    console.log(`\n📊 Summary:`);
    console.log(`   Total articles: ${articles.length}`);
    console.log(`   Articles with videos: ${articlesWithVideos.length}`);
    console.log(`   Articles without videos: ${articles.length - articlesWithVideos.length}`);

    console.log(`\n✅ Video URL fix complete!`);
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixVideoUrls();
