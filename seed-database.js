require('dotenv').config();
const { connectDB, disconnectDB } = require('./db');
const News = require('./models/News');

const sampleArticles = [
  {
    title: "Major Breakthrough in Climate Change Technology Announced",
    content: "Scientists at leading research institutions have developed a revolutionary carbon capture technology that could transform our approach to combating climate change. The new system demonstrates unprecedented efficiency in removing CO2 from the atmosphere, offering hope for meeting global emission reduction targets. Early tests show the technology can capture up to 90% of carbon emissions at a fraction of the cost of existing methods. Researchers believe this breakthrough could be scaled up for industrial deployment within the next five years, potentially reversing decades of environmental damage.",
    summary: "Scientists developed revolutionary carbon capture technology with 90% efficiency, offering new hope for climate change mitigation.",
    author: "Dr. Sarah Johnson",
    source: "Climate Science Today",
    category: "science",
    sentiment: "positive",
    sentimentScore: 0.92,
    tags: ["climate change", "technology", "environment", "carbon capture"]
  },
  {
    title: "Global Tech Giants Announce AI Safety Coalition",
    content: "Major technology companies including Google, Microsoft, and OpenAI have joined forces to create a comprehensive AI safety framework. The coalition aims to establish industry-wide standards for developing and deploying artificial intelligence systems responsibly. Key focus areas include preventing AI misuse, ensuring algorithmic fairness, and protecting user privacy. The initiative comes as governments worldwide intensify scrutiny of AI technologies. Industry leaders emphasized their commitment to transparency and accountability in AI development.",
    summary: "Leading tech companies form coalition to establish AI safety standards and responsible development practices.",
    author: "Michael Chen",
    source: "Tech Industry News",
    category: "technology",
    sentiment: "positive",
    sentimentScore: 0.88,
    tags: ["AI", "technology", "safety", "regulation"]
  },
  {
    title: "Olympic Champion Breaks World Record in Historic Performance",
    content: "In an electrifying display of athletic prowess, Olympic champion Marcus Thompson shattered the long-standing world record in the 100-meter sprint. The 23-year-old athlete crossed the finish line in an astonishing 9.58 seconds, beating the previous record by 0.11 seconds. The historic achievement took place at the World Athletics Championships in front of 80,000 spectators. Thompson's victory represents years of dedication and training, inspiring a new generation of athletes worldwide.",
    summary: "Olympic champion Marcus Thompson breaks 100m world record with stunning 9.58-second sprint performance.",
    author: "Lisa Rodriguez",
    source: "Sports Weekly",
    category: "sports",
    sentiment: "positive",
    sentimentScore: 0.95,
    tags: ["olympics", "sports", "world record", "athletics"]
  },
  {
    title: "Revolutionary Medical Treatment Shows Promise Against Cancer",
    content: "Researchers have achieved a significant milestone in cancer treatment with the development of a novel immunotherapy approach. Clinical trials demonstrate that the new treatment method effectively targets and destroys cancer cells while preserving healthy tissue. Patients in the study showed remarkable improvement, with tumor reduction rates exceeding 75% in advanced cases. The treatment works by enhancing the body's natural immune response to recognize and eliminate cancerous cells. Medical experts are optimistic about the therapy's potential to become a standard treatment option.",
    summary: "New immunotherapy approach shows 75% tumor reduction in clinical trials, offering breakthrough cancer treatment option.",
    author: "Dr. Emily Watson",
    source: "Medical Journal Today",
    category: "health",
    sentiment: "positive",
    sentimentScore: 0.91,
    tags: ["health", "cancer", "medical research", "immunotherapy"]
  },
  {
    title: "Stock Markets Experience Major Volatility Amid Economic Concerns",
    content: "Global financial markets faced significant turbulence today as investors grappled with rising inflation concerns and geopolitical tensions. Major indices experienced sharp declines, with the Dow Jones dropping 3.2% and the S&P 500 falling 2.8%. Analysts attribute the volatility to uncertainty surrounding central bank policies and international trade relations. Economic experts warn that the current instability could persist in the coming months, advising investors to maintain diversified portfolios and exercise caution in their trading strategies.",
    summary: "Global markets drop sharply amid inflation fears and geopolitical tensions, with analysts warning of continued volatility.",
    author: "Robert Martinez",
    source: "Financial Times",
    category: "business",
    sentiment: "negative",
    sentimentScore: 0.82,
    tags: ["stock market", "economy", "inflation", "finance"]
  },
  {
    title: "Blockbuster Movie Breaks Box Office Records Worldwide",
    content: "The highly anticipated superhero film 'Cosmic Guardians' has shattered box office records, earning over $500 million globally in its opening weekend. The movie's stunning visual effects and compelling storyline resonated with audiences of all ages. Critics praised the film's innovative approach to the genre and stellar performances by the ensemble cast. The success has prompted the studio to greenlight two sequels and expand the franchise into television series. Industry analysts predict the film could become one of the highest-grossing movies of all time.",
    summary: "Superhero film 'Cosmic Guardians' earns $500M in opening weekend, breaking global box office records.",
    author: "Amanda Foster",
    source: "Entertainment Weekly",
    category: "entertainment",
    sentiment: "positive",
    sentimentScore: 0.89,
    tags: ["movies", "entertainment", "box office", "film industry"]
  }
];

async function seedDatabase() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await connectDB();
    
    console.log('🗑️  Clearing existing articles...');
    await News.deleteMany({});
    
    console.log('📝 Adding sample articles...');
    const articles = await News.insertMany(sampleArticles);
    
    console.log(`✅ Successfully added ${articles.length} sample articles!`);
    console.log('\nSample articles:');
    articles.forEach(article => {
      console.log(`  - ${article.title} (${article.category})`);
    });
    
    console.log('\n✨ Database seeded successfully! You can now test the search.');
    console.log('Try searching for: "technology", "climate", "sports", "health", etc.\n');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await disconnectDB();
    process.exit(0);
  }
}

seedDatabase();
