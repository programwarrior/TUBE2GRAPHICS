import React, { useState, useEffect } from 'react';
import { InputSection } from './components/InputSection';
import { SlideCard } from './components/SlideCard';
import { SocialDashboard } from './components/SocialDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { generateInfographicStructure, generateSlideImage } from './services/geminiService';
import { storageService } from './services/storageService';
import { Slide, GenerationStatus, Platform } from './types';
import { Layout, Sparkles, ShieldCheck } from 'lucide-react';

type ViewMode = 'APP' | 'ADMIN';

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('APP');
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [topic, setTopic] = useState<string>('');
  const [currentUrl, setCurrentUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Scroll to top on load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleGenerate = async (url: string) => {
    try {
      setErrorMsg(null);
      setSlides([]); // Clear previous slides
      setTopic('');
      setCurrentUrl(url);
      setStatus(GenerationStatus.ANALYZING);
      
      // LOGGING: Log the start of generation
      storageService.logActivity('GENERATE', `Started generation for: ${url}`);
      
      // Step 1: Analyze text and create structure (now handles fetching summary internally)
      const structure = await generateInfographicStructure(url);
      setTopic(structure.topic);
      
      const initialSlides: Slide[] = structure.slides.map((s, index) => ({
        ...s,
        id: index,
        isLoadingImage: true
      }));
      
      setSlides(initialSlides);
      setStatus(GenerationStatus.GENERATING_IMAGES);

      // Step 2: Generate images for each slide in parallel
      const imagePromises = initialSlides.map(async (slide) => {
        try {
          const imageUrl = await generateSlideImage(slide.visualPrompt);
          return { id: slide.id, imageUrl };
        } catch (e) {
            console.error(`Failed to gen image for slide ${slide.id}`, e);
            return { id: slide.id, imageUrl: undefined };
        }
      });

      const results = await Promise.all(imagePromises);

      // Update state with images
      setSlides(prevSlides => prevSlides.map(slide => {
        const res = results.find(r => r.id === slide.id);
        return {
          ...slide,
          imageUrl: res?.imageUrl,
          isLoadingImage: false
        };
      }));

      setStatus(GenerationStatus.COMPLETED);

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Something went wrong during generation. Please ensure your API Key is valid and the video is public.");
      setStatus(GenerationStatus.ERROR);
    }
  };

  const handleRegenerateImage = async (id: number, prompt: string) => {
    setSlides(prev => prev.map(s => s.id === id ? { ...s, isLoadingImage: true } : s));
    try {
        const newUrl = await generateSlideImage(prompt);
        setSlides(prev => prev.map(s => s.id === id ? { ...s, imageUrl: newUrl, isLoadingImage: false } : s));
    } catch (e) {
        setSlides(prev => prev.map(s => s.id === id ? { ...s, isLoadingImage: false } : s));
    }
  };

  const simulatePost = async (platform: Platform): Promise<void> => {
    // Simulate API network delay
    await new Promise((resolve) => setTimeout(resolve, 2000 + Math.random() * 1000));
    
    // LOGGING: Log the post action to the backend
    storageService.logActivity('POST', `Posted "${topic}" to ${platform}`, platform);
    
    return Promise.resolve();
  };

  if (viewMode === 'ADMIN') {
    return <AdminDashboard onBack={() => setViewMode('APP')} />;
  }

  return (
    <div className="min-h-screen pb-20 flex flex-col">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between w-full">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-tr from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Layout className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              Tube2Graphic<span className="text-orange-400">.ai</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-slate-400 hidden sm:block">
               Powered by <span className="text-indigo-400 font-semibold">Gemini Nano Banana</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-grow w-full">
        
        {/* Intro Text */}
        {status === GenerationStatus.IDLE && (
           <div className="text-center mb-12">
              <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6 tracking-tight">
                Turn Videos into <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Viral Infographics</span>
              </h1>
              <p className="text-lg text-slate-400 max-w-2xl mx-auto">
                Paste a YouTube URL. Our AI finds the summary using <strong>Google Search</strong>, designs 
                stunning slides using <strong>Gemini 2.5 Flash Image</strong>, and prepares them for instant social posting.
              </p>
           </div>
        )}

        {/* Input Section */}
        {status === GenerationStatus.IDLE && (
            <InputSection 
              onGenerate={handleGenerate} 
              isAnalyzing={false} 
            />
        )}

        {/* Loading / Processing State */}
        {(status === GenerationStatus.ANALYZING || status === GenerationStatus.GENERATING_IMAGES) && (
            <div className="flex flex-col items-center justify-center py-20 space-y-6">
                <div className="relative">
                    <div className="w-24 h-24 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
                    </div>
                </div>
                <div className="text-center space-y-2">
                    <h3 className="text-2xl font-semibold text-white">
                        {status === GenerationStatus.ANALYZING ? 'Analysing Video Content...' : 'Painting Pixels with Gemini...'}
                    </h3>
                    <p className="text-slate-400">
                        {status === GenerationStatus.ANALYZING 
                            ? 'Gemini is searching for the video summary and extracting insights.' 
                            : 'Generating custom vector illustrations for your slides.'}
                    </p>
                </div>
            </div>
        )}

        {/* Error State */}
        {status === GenerationStatus.ERROR && (
            <div className="max-w-2xl mx-auto bg-red-500/10 border border-red-500/50 rounded-xl p-6 text-center">
                <h3 className="text-xl font-bold text-red-400 mb-2">Generation Failed</h3>
                <p className="text-slate-300 mb-6">{errorMsg}</p>
                <button 
                    onClick={() => setStatus(GenerationStatus.IDLE)}
                    className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                    Try Again
                </button>
            </div>
        )}

        {/* Results View */}
        {status === GenerationStatus.COMPLETED && (
            <div className="animate-fade-in-up">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-white mb-1">{topic}</h2>
                        <p className="text-slate-400">Generated Infographic Carousel</p>
                    </div>
                    <button 
                        onClick={() => setStatus(GenerationStatus.IDLE)}
                        className="text-slate-400 hover:text-white transition-colors"
                    >
                        Create New
                    </button>
                </div>

                {/* Changed to responsive grid for carousel look */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                    {slides.map(slide => (
                        <SlideCard 
                            key={slide.id} 
                            slide={slide} 
                            onRegenerateImage={handleRegenerateImage} 
                        />
                    ))}
                </div>

                <SocialDashboard onPost={simulatePost} />
            </div>
        )}

      </main>
      
      {/* Footer with Admin Link */}
      <footer className="w-full border-t border-slate-800 py-6 text-center">
         <p className="text-slate-600 text-sm mb-2">&copy; 2024 Tube2Graphic AI. All rights reserved.</p>
         <button 
            onClick={() => setViewMode('ADMIN')}
            className="text-xs text-slate-700 hover:text-slate-500 flex items-center justify-center mx-auto gap-1"
         >
            <ShieldCheck className="w-3 h-3" /> Admin Portal
         </button>
      </footer>
    </div>
  );
};

export default App;