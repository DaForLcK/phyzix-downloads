import React, { createContext, useContext, useState, useEffect } from 'react';

export interface FavoritesData {
  topics: string[];
  formulas: string[];
  terms: string[];
  tasks?: string[];
  inventions?: string[];
}

interface FavoritesContextType {
  favorites: FavoritesData;
  toggleFavorite: (type: 'topics' | 'formulas' | 'terms' | 'tasks' | 'inventions', id: string) => void;
  isFavorite: (type: 'topics' | 'formulas' | 'terms' | 'tasks' | 'inventions', id: string) => boolean;
  totalCount: number;
}

const FavoritesContext = createContext<FavoritesContextType>({
  favorites: { topics: [], formulas: [], terms: [], tasks: [], inventions: [] },
  toggleFavorite: () => {},
  isFavorite: () => false,
  totalCount: 0,
});

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [favorites, setFavorites] = useState<FavoritesData>(() => {
    try {
      const saved = localStorage.getItem('app_physics_favorites');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          topics: Array.isArray(parsed.topics) ? parsed.topics : [],
          formulas: Array.isArray(parsed.formulas) ? parsed.formulas : [],
          terms: Array.isArray(parsed.terms) ? parsed.terms : [],
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
          inventions: Array.isArray(parsed.inventions) ? parsed.inventions.filter((id:unknown)=>typeof id==='string') : [],
        };
      }
    } catch (e) {
      console.error('Error loading favorites from localStorage', e);
    }
    return { topics: [], formulas: [], terms: [], tasks: [], inventions: [] };
  });

  useEffect(() => {
    try {
      localStorage.setItem('app_physics_favorites', JSON.stringify(favorites));
    } catch (e) {
      console.error('Error saving favorites to localStorage', e);
    }
  }, [favorites]);

  const toggleFavorite = (type: 'topics' | 'formulas' | 'terms' | 'tasks' | 'inventions', id: string) => {
    setFavorites((prev) => {
      const currentList = prev[type] || [];
      const exists = currentList.includes(id);
      const updatedList = exists
        ? currentList.filter((item) => item !== id)
        : [...currentList, id];

      return {
        ...prev,
        [type]: updatedList,
      };
    });
  };

  const isFavorite = (type: 'topics' | 'formulas' | 'terms' | 'tasks' | 'inventions', id: string) => {
    return Boolean(favorites[type]?.includes(id));
  };

  const totalCount =
    (favorites.topics?.length || 0) +
    (favorites.formulas?.length || 0) +
    (favorites.terms?.length || 0) +
    (favorites.tasks?.length || 0) + (favorites.inventions?.length || 0);

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        toggleFavorite,
        isFavorite,
        totalCount,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => useContext(FavoritesContext);
