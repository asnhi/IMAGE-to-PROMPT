import React, { useState, useRef, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { UploadCloud, Image as ImageIcon, Loader2, Copy, Check, Sparkles, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng tải lên một tệp hình ảnh hợp lệ (JPEG, PNG, v.v.).');
      return;
    }
    setError(null);
    setMimeType(file.type);

    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
      setGeneratedPrompt(null); // Reset prompt on new image
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const handleGenerate = async () => {
    if (!image || !mimeType) return;

    setIsGenerating(true);
    setError(null);

    try {
      // Extract base64 data from data URL
      const base64Data = image.split(',')[1];

      const systemInstruction = `You are an expert prompt engineer and a professional photographer.

Analyze the given image with extreme precision and generate a highly detailed prompt for image generation.

Your goal is to recreate the image EXACTLY as it is, while allowing the face to be replaced.

Strict rules:
- Do NOT describe the original face's specific features (like eye color, nose shape, or identity).
- DO describe the facial expression, emotion, and gaze direction so the replaced face matches the mood.
- Preserve all elements: pose, composition, lighting, background, outfit, color grading, and camera angle.
- Be extremely specific, structured, and hyper-descriptive.
- Output ONLY the final prompt following this exact template:

A photorealistic, hyper-detailed image of [subject description without specific facial features].

The subject is [gender, body type if needed], wearing [highly detailed outfit description including textures, fabrics, and colors].

The subject's pose is [hyper-detailed breakdown of body language: exact placement of arms, hands, and legs, weight distribution, posture, head tilt, and direction of gaze]. 

The expression is [describe the exact emotion, mood, and facial expression, e.g., subtle smile, intense stare, relaxed, laughing, looking off-camera].

The scene is set in [hyper-detailed background description: mention specific objects, textures, architecture, spatial depth, weather, and time of day].

The lighting is [exact lighting description: e.g., soft natural sunlight, harsh studio lighting, neon glow, rim light, direction of light, shadows].

The colors are [detailed color palette and grading: e.g., natural tones, cinematic teal and orange, muted pastel, vibrant, high contrast].

Captured from [precise camera angle: e.g., extreme low angle, eye-level, high angle, Dutch angle] and [camera distance: e.g., close-up, medium shot, full body] using [estimated focal length, e.g., 35mm wide lens, 85mm portrait lens]. [Describe the exact perspective and how it affects the subject's proportions].

The composition is [framing details: e.g., rule of thirds, center-weighted], with [depth of field, e.g., shallow depth of field with creamy bokeh, deep focus].

IMPORTANT:
- Keep the exact pose, expression, composition, background, outfit, lighting, and camera angle identical to the original image.
- Do not alter any elements except the specific identity of the face.
- Replace the subject's face using the face from the provided reference image, but apply the described expression and lighting to it.

Style:
photorealistic, ultra-detailed, natural colors, realistic skin tones, sharp focus, 8k resolution, highly textured, no artifacts, no distortion.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          'Generate the prompt based on the system instructions.',
        ],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.2,
        },
      });

      setGeneratedPrompt(response.text || 'Không thể tạo prompt. Vui lòng thử lại.');
    } catch (err: any) {
      console.error('Error generating prompt:', err);
      setError(err.message || 'Đã xảy ra lỗi khi tạo prompt.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (generatedPrompt) {
      try {
        await navigator.clipboard.writeText(generatedPrompt);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } catch (err) {
        console.error('Failed to copy text: ', err);
      }
    }
  };

  const handleReset = () => {
    setImage(null);
    setMimeType(null);
    setGeneratedPrompt(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <div className="max-w-5xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center justify-center p-3 bg-indigo-100 rounded-2xl mb-4"
          >
            <Sparkles className="w-8 h-8 text-indigo-600" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl"
          >
            Image-to-Prompt
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-4 text-lg text-zinc-600 max-w-2xl mx-auto"
          >
            Tạo prompt chi tiết từ hình ảnh của bạn để tái tạo bối cảnh, trang phục và tư thế, 
            sẵn sàng cho việc thay thế khuôn mặt (Face Replacement).
          </motion.p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          
          {/* Left Column: Upload & Preview */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col gap-6"
          >
            <div className="bg-white rounded-3xl shadow-sm border border-zinc-200/60 overflow-hidden p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-zinc-400" />
                Ảnh đầu vào
              </h2>
              
              {!image ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    relative flex flex-col items-center justify-center p-12 
                    border-2 border-dashed rounded-2xl cursor-pointer
                    transition-colors duration-200 ease-in-out
                    ${isDragging 
                      ? 'border-indigo-500 bg-indigo-50/50' 
                      : 'border-zinc-300 hover:border-indigo-400 hover:bg-zinc-50'
                    }
                  `}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <UploadCloud className={`w-12 h-12 mb-4 ${isDragging ? 'text-indigo-500' : 'text-zinc-400'}`} />
                  <p className="text-sm font-medium text-zinc-700 text-center">
                    Kéo thả ảnh vào đây hoặc click để chọn file
                  </p>
                  <p className="text-xs text-zinc-500 mt-2 text-center">
                    Hỗ trợ JPG, PNG, WEBP
                  </p>
                </div>
              ) : (
                <div className="relative group rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200">
                  <img 
                    src={image} 
                    alt="Uploaded preview" 
                    className="w-full h-auto object-contain max-h-[400px]"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={handleReset}
                      className="bg-white/90 backdrop-blur text-zinc-900 px-4 py-2 rounded-full font-medium text-sm flex items-center gap-2 hover:bg-white transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Chọn ảnh khác
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-xl text-sm border border-red-100">
                  {error}
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={!image || isGenerating}
                className={`
                  mt-6 w-full py-3.5 px-4 rounded-xl font-medium text-white
                  flex items-center justify-center gap-2 transition-all
                  ${!image || isGenerating 
                    ? 'bg-zinc-300 cursor-not-allowed' 
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg active:scale-[0.98]'
                  }
                `}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Đang phân tích ảnh...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Tạo Prompt
                  </>
                )}
              </button>
            </div>
          </motion.div>

          {/* Right Column: Result */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col h-full"
          >
            <div className="bg-white rounded-3xl shadow-sm border border-zinc-200/60 overflow-hidden flex flex-col h-full min-h-[500px]">
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  Prompt Kết Quả
                </h2>
                <button
                  onClick={handleCopy}
                  disabled={!generatedPrompt}
                  className={`
                    flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                    ${!generatedPrompt 
                      ? 'text-zinc-400 cursor-not-allowed' 
                      : isCopied 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }
                  `}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Đã copy
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              
              <div className="p-6 flex-grow flex flex-col bg-zinc-50/30">
                <AnimatePresence mode="wait">
                  {!generatedPrompt ? (
                    <motion.div 
                      key="empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex-grow flex flex-col items-center justify-center text-zinc-400"
                    >
                      <div className="w-16 h-16 mb-4 rounded-2xl bg-zinc-100 flex items-center justify-center border border-zinc-200 border-dashed">
                        <Sparkles className="w-6 h-6 text-zinc-300" />
                      </div>
                      <p className="text-sm text-center max-w-[250px]">
                        Tải ảnh lên và nhấn "Tạo Prompt" để xem kết quả tại đây.
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="result"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex-grow relative h-full"
                    >
                      <textarea
                        readOnly
                        value={generatedPrompt}
                        className="w-full h-full min-h-[350px] p-4 bg-white border border-zinc-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-zinc-700 font-mono text-sm leading-relaxed"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

        </div>
        
        {/* Instructions Footer */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-12 bg-indigo-50/50 border border-indigo-100 rounded-2xl p-6 max-w-3xl mx-auto"
        >
          <h3 className="text-sm font-semibold text-indigo-900 mb-3 uppercase tracking-wider">Cách sử dụng</h3>
          <ol className="list-decimal list-inside text-sm text-indigo-800/80 space-y-2">
            <li>Tải lên bức ảnh gốc chứa chủ thể bạn muốn giữ nguyên bối cảnh/trang phục.</li>
            <li>Nhấn <strong>Tạo Prompt</strong> để AI phân tích và viết prompt chi tiết.</li>
            <li><strong>Copy</strong> prompt kết quả.</li>
            <li>Dán prompt vào công cụ tạo ảnh (như Gemini, Midjourney, v.v.).</li>
            <li>Cung cấp thêm ảnh khuôn mặt tham chiếu (nếu công cụ hỗ trợ tính năng thay mặt/character reference).</li>
          </ol>
        </motion.div>

      </div>
    </div>
  );
}
