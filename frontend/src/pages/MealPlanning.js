import React, { useState, useEffect, useContext } from 'react';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';
import './MealPlanning.css';

const MealPlanning = () => {
  const { user } = useContext(AuthContext);
  const [mealPlans, setMealPlans] = useState([]);
  const [meals, setMeals] = useState([]);
  const [selectedMeal, setSelectedMeal] = useState('');
  const [date, setDate] = useState('');

  useEffect(() => {
    if (user) {
      fetchMealPlans();
      fetchMeals();
    }
  }, [user]);

  const fetchMealPlans = async () => {
    try {
      const { data } = await api.getMealPlans();
      setMealPlans(data);
    } catch (error) {
      console.error('Failed to fetch meal plans');
    }
  };

  const fetchMeals = async () => {
    try {
      const { data } = await api.getMeals();
      setMeals(data);
    } catch (error) {
      console.error('Failed to fetch meals');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createMealPlan({ mealId: selectedMeal, date });
      fetchMealPlans();
      setSelectedMeal('');
      setDate('');
    } catch (error) {
      alert('Failed to create meal plan');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteMealPlan(id);
      fetchMealPlans();
    } catch (error) {
      alert('Failed to delete meal plan');
    }
  };

  if (!user) return <div className="container mt-5"><p>Please login</p></div>;

  return (
    <div className="container mt-4 planning-page-wrap">
      <h1 className="text-center mb-4 planning-title">Meal Planning</h1>
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card planning-card">
            <div className="card-header planning-card-header">
              <h3>Add Meal Plan</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleCreate}>
                <div className="mb-3">
                  <label htmlFor="meal" className="form-label">Select Meal</label>
                  <select
                    className="form-select planning-input"
                    id="meal"
                    value={selectedMeal}
                    onChange={(e) => setSelectedMeal(e.target.value)}
                    required
                  >
                    <option value="">Select Meal</option>
                    {Array.isArray(meals) && meals.filter(meal => meal !== null).map((meal) => (
                      <option key={meal._id} value={meal._id}>{meal.name}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
                  <label htmlFor="date" className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control planning-input"
                    id="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn planning-primary-btn w-100">Add to Plan</button>
              </form>
            </div>
          </div>
        </div>
      </div>
      <div className="row mt-4">
        {Array.isArray(mealPlans) && mealPlans.length > 0 ? (
          mealPlans.map((plan) => (
            <div key={plan._id} className="col-md-4 mb-3">
              <div className="card planning-item-card">
                <div className="card-body">
                  <h5 className="card-title">{plan.mealId ? plan.mealId.name : 'Meal Unavailable'}</h5>
                  <p className="card-text">Date: {new Date(plan.date).toLocaleDateString()}</p>
                  <button className="btn planning-danger-btn" onClick={() => handleDelete(plan._id)}>Delete</button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-12">
            <p className="text-center text-muted">No meal plans yet. Add one above!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MealPlanning;