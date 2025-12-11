import { Guest, Photo, PixConfig } from '../types';

const GUESTS_KEY = 'wedding_app_guests';
const PHOTOS_KEY = 'wedding_app_photos';
const ADMIN_PASSWORD_KEY = 'wedding_app_admin_password';
const PIX_CONFIG_KEY = 'wedding_app_pix_config';
const COVER_PHOTO_KEY = 'wedding_app_cover_photo';
const ADMIN_SESSION_KEY = 'wedding_app_admin_session';

// Helper to simulate delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const StorageService = {
  // --- Guest Methods ---
  getGuests: (): Guest[] => {
    const data = localStorage.getItem(GUESTS_KEY);
    return data ? JSON.parse(data) : [];
  },

  addGuest: async (guest: Omit<Guest, 'id' | 'confirmedAt'>): Promise<Guest> => {
    await delay(500); // Simulate network
    const guests = StorageService.getGuests();
    const newGuest: Guest = {
      ...guest,
      id: crypto.randomUUID(),
      confirmedAt: new Date().toISOString(),
    };
    guests.push(newGuest);
    localStorage.setItem(GUESTS_KEY, JSON.stringify(guests));
    return newGuest;
  },

  deleteGuest: (id: string): void => {
    const guests = StorageService.getGuests().filter(g => g.id !== id);
    localStorage.setItem(GUESTS_KEY, JSON.stringify(guests));
  },

  // --- Photo Methods ---
  getPhotos: (): Photo[] => {
    const data = localStorage.getItem(PHOTOS_KEY);
    // Initialize with some dummy data if empty
    if (!data) {
      const initialPhotos: Photo[] = [
        {
          id: '1',
          url: 'https://picsum.photos/800/800?random=1',
          caption: 'Nosso noivado!',
          uploader: 'Cynthya',
          comments: [],
          likes: 12,
          createdAt: new Date().toISOString(),
        },
        {
          id: '2',
          url: 'https://picsum.photos/800/600?random=2',
          caption: 'Dia inesquecível',
          uploader: 'Madilson',
          comments: [],
          likes: 8,
          createdAt: new Date().toISOString(),
        }
      ];
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(initialPhotos));
      return initialPhotos;
    }
    return JSON.parse(data);
  },

  addPhoto: async (file: File, caption: string, uploader: string): Promise<Photo> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const photos = StorageService.getPhotos();
        const newPhoto: Photo = {
          id: crypto.randomUUID(),
          url: base64String,
          caption,
          uploader,
          comments: [],
          likes: 0,
          createdAt: new Date().toISOString(),
        };
        // Prepend to show newest first
        const updatedPhotos = [newPhoto, ...photos];
        try {
            localStorage.setItem(PHOTOS_KEY, JSON.stringify(updatedPhotos));
            resolve(newPhoto);
        } catch (e) {
            reject("Storage quota exceeded (image too big for local storage demo)");
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  deletePhoto: (id: string): Photo[] => {
    // Convert both to string to be safe against type mismatches
    const photos = StorageService.getPhotos().filter(p => String(p.id) !== String(id));
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
    return photos;
  },

  deletePhotos: (ids: string[]): Photo[] => {
    const idsSet = new Set(ids.map(id => String(id)));
    const photos = StorageService.getPhotos().filter(p => !idsSet.has(String(p.id)));
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
    return photos;
  },

  addComment: (photoId: string, author: string, text: string) => {
    const photos = StorageService.getPhotos();
    const photoIndex = photos.findIndex(p => p.id === photoId);
    if (photoIndex > -1) {
      photos[photoIndex].comments.push({
        id: crypto.randomUUID(),
        author,
        text,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
    }
    return photos;
  },

  deleteComment: (photoId: string, commentId: string) => {
    const photos = StorageService.getPhotos();
    const photoIndex = photos.findIndex(p => p.id === photoId);
    if (photoIndex > -1) {
      photos[photoIndex].comments = photos[photoIndex].comments.filter(c => c.id !== commentId);
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
    }
    return photos;
  },

  likePhoto: (photoId: string) => {
    const photos = StorageService.getPhotos();
    const photoIndex = photos.findIndex(p => p.id === photoId);
    if (photoIndex > -1) {
      photos[photoIndex].likes += 1;
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
    }
    return photos;
  },

  unlikePhoto: (photoId: string) => {
    const photos = StorageService.getPhotos();
    const photoIndex = photos.findIndex(p => p.id === photoId);
    if (photoIndex > -1) {
      photos[photoIndex].likes = Math.max(0, photos[photoIndex].likes - 1);
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos));
    }
    return photos;
  },

  // --- Admin Methods ---
  getAdminPassword: (): string => {
    return localStorage.getItem(ADMIN_PASSWORD_KEY) || 'amor2025';
  },

  setAdminPassword: (password: string): void => {
    localStorage.setItem(ADMIN_PASSWORD_KEY, password);
  },

  loginAdmin: (): void => {
    localStorage.setItem(ADMIN_SESSION_KEY, 'true');
  },

  logoutAdmin: (): void => {
    localStorage.removeItem(ADMIN_SESSION_KEY);
  },

  isAdminLoggedIn: (): boolean => {
    return localStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  },

  getCoverPhoto: (): string => {
    return localStorage.getItem(COVER_PHOTO_KEY) || '';
  },

  saveCoverPhoto: (base64: string): void => {
    localStorage.setItem(COVER_PHOTO_KEY, base64);
  },

  // --- PIX Methods ---
  getPixConfig: (): PixConfig => {
    const data = localStorage.getItem(PIX_CONFIG_KEY);
    return data ? JSON.parse(data) : { qrCodeBase64: '', pixKey: '' };
  },

  savePixConfig: (config: PixConfig): void => {
    localStorage.setItem(PIX_CONFIG_KEY, JSON.stringify(config));
  }
};