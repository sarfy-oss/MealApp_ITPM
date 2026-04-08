import React, { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';
import './Favorite.css';

const Favorite = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    const fetchFavorites = async () => {
      try {
        const { data } = await api.getMeals();
        const allMeals = Array.isArray(data) ? data : [];
        const favoriteIds = JSON.parse(localStorage.getItem(`favorites_${user?._id}`) || '[]');
        const favoriteMeals = allMeals.filter((meal) => favoriteIds.includes(meal._id));
        setFavorites(favoriteMeals);
      } catch (error) {
        setFavorites([]);
      }
    };

    if (user) {
      fetchFavorites();
    }
  }, [user]);

  const removeFavorite = (mealId) => {
    const favoriteIds = JSON.parse(localStorage.getItem(`favorites_${user?._id}`) || '[]');
    const updated = favoriteIds.filter((id) => id !== mealId);
    localStorage.setItem(`favorites_${user?._id}`, JSON.stringify(updated));
    setFavorites((prev) => prev.filter((meal) => meal._id !== mealId));
  };

  const getMealImageUrl = (image) => {
    const defaultImage = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="900" height="500" viewBox="0 0 900 500"%3E%3Crect width="900" height="500" fill="%23eceff3"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%2364748b" font-family="Arial" font-size="40"%3ENo Meal Image%3C/text%3E%3C/svg%3E';
    if (!image) return defaultImage;
    const normalizedPath = String(image).replace(/\\/g, '/');
    if (normalizedPath.startsWith('data:image/') || normalizedPath.startsWith('http://') || normalizedPath.startsWith('https://')) {
      return normalizedPath;
    }
    return `http://localhost:5000/${normalizedPath.replace(/^\/+/, '')}`;
  };

  if (!user) return <div className="container mt-4">Please login</div>;

  return (
    <div className="container mt-4 favorite-page-wrap">
      <h1 className="favorite-title">Your Favourite Meals</h1>
      {favorites.length === 0 ? (
        <div className="favorite-empty">No favourites yet. Add meals from the Meals page.</div>
      ) : (
        <div className="row">
          {favorites.map((meal) => (
            <div key={meal._id} className="col-md-6 col-xl-4 mb-4">
              <div className="card h-100 favorite-card">
                <img
                  src={getMealImageUrl(meal.image)}
                  alt={meal.name}
                  className="card-img-top"
                  style={{ height: '200px', objectFit: 'cover' }}
                />
                <div className="card-body">
                  <h5 className="card-title">{meal.name}</h5>
                  <p className="card-text">{meal.description}</p>
                  <p className="favorite-price"><strong>LKR {meal.price}</strong></p>
                  <div className="d-flex gap-2 mt-3">
                    <Link to={`/meals/${meal._id}`} className="btn favorite-btn-secondary flex-grow-1">View</Link>
                    <button onClick={() => navigate('/order', { state: { mealId: meal._id } })} className="btn favorite-btn-primary flex-grow-1">Order</button>
                  </div>
                  <button className="btn favorite-remove-btn mt-2 w-100" onClick={() => removeFavorite(meal._id)}>
                    Remove Favourite
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorite;
