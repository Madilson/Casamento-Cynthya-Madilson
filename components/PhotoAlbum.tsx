import React, { useState, useEffect, useRef } from 'react';
import { StorageService } from '../services/storageService';
import { Photo } from '../types';
import { Camera, Heart, MessageCircle, Send, X, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';

interface FlyingHeart {
  id: number;
  left: number; // horizontal offset
  delay: number;
  tx: number; // trajectory x
}

const PhotoAlbum: React.FC = () => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploaderName, setUploaderName] = useState('');
  const [caption, setCaption] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States for commenting
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');

  // State for animation
  const [flyingHearts, setFlyingHearts] = useState<Record<string, FlyingHeart[]>>({});

  // State for Carousel
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = () => {
    setPhotos(StorageService.getPhotos());
  };

  // Carousel Auto-play effect
  useEffect(() => {
    if (photos.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % Math.min(photos.length, 5));
    }, 5000); // 5 seconds per slide

    return () => clearInterval(interval);
  }, [photos.length]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      // Open modal to get details
      setShowUploadModal(true);
    }
  };

  const submitPhoto = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file || !uploaderName) {
        alert("Por favor, selecione uma foto e digite seu nome.");
        return;
    }

    setIsUploading(true);
    try {
      await StorageService.addPhoto(file, caption, uploaderName);
      loadPhotos();
      setShowUploadModal(false);
      setCaption('');
      setUploaderName('');
      // Reset slide to 0 to show new photo immediately
      setCurrentSlide(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error) {
      alert("Erro ao enviar foto. Tente uma imagem menor.");
    } finally {
      setIsUploading(false);
    }
  };

  const triggerHeartAnimation = (photoId: string) => {
    const heartCount = 6;
    const newHearts: FlyingHeart[] = [];

    for (let i = 0; i < heartCount; i++) {
      newHearts.push({
        id: Date.now() + i,
        left: Math.random() * 40 - 20, // Random X start pos relative to center
        delay: Math.random() * 0.3,
        tx: Math.random() * 40 - 20, // Trajectory X
      });
    }

    setFlyingHearts(prev => ({ ...prev, [photoId]: newHearts }));

    // Cleanup after animation finishes
    setTimeout(() => {
      setFlyingHearts(prev => {
        const newState = { ...prev };
        delete newState[photoId];
        return newState;
      });
    }, 1200);
  };

  const handleLike = (id: string) => {
    setPhotos(StorageService.likePhoto(id));
    triggerHeartAnimation(id);
  };

  const handleCommentSubmit = (photoId: string) => {
    if (!commentText || !commentAuthor) return;
    setPhotos(StorageService.addComment(photoId, commentAuthor, commentText));
    setCommentText('');
    setCommentAuthor('');
    setActiveCommentId(null);
  };

  const handleDeletePhoto = (photoId: string) => {
    // Check if user is admin via simple prompt
    const password = prompt("Para excluir, digite a senha de administrador:");
    if (password === null) return; // User cancelled

    if (password === StorageService.getAdminPassword()) {
        const updatedPhotos = StorageService.deletePhoto(photoId);
        setPhotos(updatedPhotos);
        alert("Foto excluída com sucesso!");
    } else {
        alert("Senha incorreta.");
    }
  };

  // Get top 5 photos for carousel
  const featuredPhotos = photos.slice(0, 5);

  return (
    <div className="pb-20 max-w-2xl mx-auto">
      
      {/* Carousel Section */}
      {featuredPhotos.length > 0 && (
        <div className="relative w-full h-64 md:h-80 mb-8 rounded-xl overflow-hidden shadow-xl bg-gray-200 group">
          {featuredPhotos.map((photo, index) => (
            <div 
              key={photo.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
            >
              <img 
                src={photo.url} 
                alt="Featured memory" 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex flex-col justify-end p-4">
                 <p className="text-white font-serif-display text-sm tracking-wide opacity-90">
                    Postado por {photo.uploader}
                 </p>
                 {photo.caption && (
                    <p className="text-white/80 text-xs italic mt-1 truncate">{photo.caption}</p>
                 )}
              </div>
            </div>
          ))}

          {/* Carousel Indicators */}
          <div className="absolute bottom-3 left-0 right-0 z-20 flex justify-center space-x-2">
            {featuredPhotos.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className={`transition-all duration-300 rounded-full shadow-sm ${
                  idx === currentSlide 
                    ? 'w-6 h-1.5 bg-white' 
                    : 'w-1.5 h-1.5 bg-white/50 hover:bg-white/80'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Upload Header */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-6 text-center border-b-4 border-pink-500">
        <h2 className="text-2xl font-serif-display text-blue-900 mb-2">Álbum de Casamento</h2>
        <p className="text-gray-600 mb-4 text-sm">Compartilhe seus momentos favoritos conosco!</p>
        
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*"
          onChange={handleFileChange}
        />
        <button 
          onClick={() => fileInputRef.current?.click()}
          className="bg-pink-600 text-white px-6 py-2 rounded-full flex items-center justify-center space-x-2 mx-auto hover:bg-pink-700 transition-colors shadow-lg active:scale-95 transform"
        >
          <Camera className="w-5 h-5" />
          <span>Postar Foto</span>
        </button>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm animate-fade-in">
            <h3 className="text-lg font-bold text-blue-900 mb-4">Detalhes da Foto</h3>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Seu nome"
                value={uploaderName}
                onChange={e => setUploaderName(e.target.value)}
                className="w-full border p-2 rounded focus:ring-2 focus:ring-pink-500 outline-none"
              />
              <input
                type="text"
                placeholder="Legenda (opcional)"
                value={caption}
                onChange={e => setCaption(e.target.value)}
                className="w-full border p-2 rounded focus:ring-2 focus:ring-pink-500 outline-none"
              />
              <div className="flex space-x-2">
                <button 
                  onClick={submitPhoto} 
                  disabled={isUploading}
                  className="flex-1 bg-blue-900 text-white py-2 rounded hover:bg-blue-800 disabled:opacity-50 transition-colors"
                >
                  {isUploading ? 'Enviando...' : 'Publicar'}
                </button>
                <button 
                  onClick={() => {
                      setShowUploadModal(false);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                  }} 
                  className="flex-1 bg-gray-200 text-gray-800 py-2 rounded hover:bg-gray-300 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Feed */}
      <div className="space-y-6">
        {photos.map(photo => (
          <div key={photo.id} className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-100 transition-all hover:shadow-xl">
            <div className="p-3 flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center font-bold text-sm">
                  {photo.uploader.charAt(0).toUpperCase()}
                </div>
                <span className="ml-2 font-semibold text-sm text-gray-800">{photo.uploader}</span>
              </div>
              
              <button 
                onClick={() => handleDeletePhoto(photo.id)}
                className="text-gray-300 hover:text-red-500 p-1 rounded-full transition-colors"
                title="Excluir (Admin)"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            
            <img src={photo.url} alt={photo.caption} className="w-full h-auto max-h-96 object-cover" />
            
            <div className="p-4">
              <div className="flex items-center space-x-4 mb-2">
                <button 
                  onClick={() => handleLike(photo.id)} 
                  className="flex items-center space-x-1 text-gray-600 hover:text-red-500 relative group"
                >
                  <Heart className={`w-6 h-6 transition-transform duration-200 active:scale-125 ${photo.likes > 0 ? 'text-red-500 fill-red-500' : ''}`} />
                  <span>{photo.likes}</span>

                  {/* Floating Hearts Animation Container */}
                  {flyingHearts[photo.id]?.map((heart) => (
                    <Heart 
                      key={heart.id}
                      className="w-5 h-5 text-red-500 fill-red-500 absolute bottom-4 animate-float-heart pointer-events-none"
                      style={{
                        left: `${heart.left}px`,
                        animationDelay: `${heart.delay}s`,
                        // We use a CSS variable for the horizontal trajectory in the keyframe
                        // @ts-ignore
                        '--tx': `${heart.tx}px`
                      }}
                    />
                  ))}
                </button>
                <button onClick={() => setActiveCommentId(activeCommentId === photo.id ? null : photo.id)} className="flex items-center space-x-1 text-gray-600 hover:text-blue-500 transition-colors">
                  <MessageCircle className="w-6 h-6" />
                  <span>{photo.comments.length}</span>
                </button>
              </div>

              {photo.caption && (
                <p className="text-gray-800 mb-2">
                  <span className="font-bold mr-2">{photo.uploader}</span>
                  {photo.caption}
                </p>
              )}

              {/* Comments Section */}
              {activeCommentId === photo.id && (
                <div className="mt-4 bg-gray-50 p-3 rounded-lg animate-fade-in">
                  <div className="max-h-32 overflow-y-auto space-y-2 mb-3">
                    {photo.comments.map(c => (
                      <div key={c.id} className="text-sm">
                        <span className="font-bold text-blue-900">{c.author}</span>: {c.text}
                      </div>
                    ))}
                    {photo.comments.length === 0 && <p className="text-xs text-gray-400 italic">Sem comentários ainda.</p>}
                  </div>
                  
                  <div className="flex flex-col space-y-2">
                    <input 
                      type="text" 
                      placeholder="Seu nome" 
                      className="text-sm border p-1 rounded focus:border-pink-500 outline-none"
                      value={commentAuthor}
                      onChange={e => setCommentAuthor(e.target.value)}
                    />
                    <div className="flex">
                        <input 
                        type="text" 
                        placeholder="Escreva um comentário..." 
                        className="flex-1 text-sm border p-1 rounded-l focus:border-pink-500 outline-none"
                        value={commentText}
                        onChange={e => setCommentText(e.target.value)}
                        />
                        <button 
                        onClick={() => handleCommentSubmit(photo.id)}
                        className="bg-blue-900 text-white px-3 rounded-r hover:bg-blue-800 transition-colors"
                        >
                        <Send className="w-4 h-4" />
                        </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PhotoAlbum;