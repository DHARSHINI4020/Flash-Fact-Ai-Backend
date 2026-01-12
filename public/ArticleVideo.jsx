import React, { useState, useEffect } from 'react';

/**
 * ArticleVideo Component
 * Displays an article with its generated video
 * 
 * Usage:
 * <ArticleVideo articleId="YOUR_ARTICLE_ID" />
 */
const ArticleVideo = ({ articleId }) => {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generating, setGenerating] = useState(false);
  
  const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:3000';
  
  useEffect(() => {
    if (articleId) {
      fetchArticle();
    }
  }, [articleId]);
  
  const fetchArticle = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${API_BASE}/api/news/${articleId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch article');
      }
      
      const data = await response.json();
      setArticle(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  const generateVideo = async () => {
    try {
      setGenerating(true);
      setError(null);
      
      const response = await fetch(
        `${API_BASE}/api/news/${articleId}/generate-video`,
        { method: 'POST' }
      );
      
      if (!response.ok) {
        throw new Error('Failed to generate video');
      }
      
      const result = await response.json();
      
      // Update article with new video URL
      setArticle(prev => ({
        ...prev,
        videoUrl: result.videoUrl
      }));
      
      alert('Video generated successfully!');
    } catch (err) {
      setError(`Video generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        <strong>Error:</strong> {error}
      </div>
    );
  }
  
  if (!article) {
    return (
      <div className="text-gray-500 text-center p-8">
        No article found
      </div>
    );
  }
  
  return (
    <div className="max-w-4xl mx-auto">
      {/* Article Header */}
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          {article.title}
        </h1>
        
        <div className="flex gap-3 flex-wrap">
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
            {article.category || 'other'}
          </span>
          
          {article.sentiment && (
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
              article.sentiment === 'positive' 
                ? 'bg-green-100 text-green-800'
                : article.sentiment === 'negative'
                ? 'bg-red-100 text-red-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              {article.sentiment}
            </span>
          )}
          
          <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm">
            👁️ {article.viewCount || 0} views
          </span>
        </div>
      </div>
      
      {/* Video Section */}
      {article.videoUrl ? (
        <div className="mb-6 bg-black rounded-lg overflow-hidden shadow-lg">
          <video 
            controls 
            className="w-full"
            preload="metadata"
            poster="/placeholder-video.png"
          >
            <source 
              src={`${API_BASE}${article.videoUrl}`} 
              type="video/mp4" 
            />
            Your browser does not support the video tag.
          </video>
        </div>
      ) : (
        <div className="mb-6 bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-yellow-900 mb-2">
                No Video Available
              </h3>
              <p className="text-yellow-800">
                This article doesn't have a video yet. Generate one to enhance engagement!
              </p>
            </div>
            
            <button
              onClick={generateVideo}
              disabled={generating}
              className={`px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold 
                hover:bg-blue-700 transition-colors flex items-center gap-2
                ${generating ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {generating ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle 
                      className="opacity-25" 
                      cx="12" 
                      cy="12" 
                      r="10" 
                      stroke="currentColor" 
                      strokeWidth="4"
                      fill="none"
                    />
                    <path 
                      className="opacity-75" 
                      fill="currentColor" 
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  🎬 Generate Video
                </>
              )}
            </button>
          </div>
        </div>
      )}
      
      {/* Summary */}
      {article.summary && (
        <div className="mb-6 p-6 bg-blue-50 border-l-4 border-blue-500 rounded-r-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Summary</h3>
          <p className="text-gray-700 leading-relaxed">
            {article.summary}
          </p>
        </div>
      )}
      
      {/* Full Content */}
      <div className="prose prose-lg max-w-none">
        <div className="text-gray-800 leading-relaxed whitespace-pre-wrap">
          {article.content}
        </div>
      </div>
      
      {/* Article Metadata */}
      <div className="mt-8 pt-6 border-t border-gray-200 text-sm text-gray-500">
        <div className="flex gap-6 flex-wrap">
          {article.author && (
            <span>Author: <strong>{article.author}</strong></span>
          )}
          {article.source && (
            <span>Source: <strong>{article.source}</strong></span>
          )}
          <span>
            Published: {new Date(article.publishedAt).toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ArticleVideo;

