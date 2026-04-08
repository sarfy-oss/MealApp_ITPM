import React, { useState, useEffect, useMemo, useContext } from 'react';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';
import './MealPlanning.css';

const TIME_OPTIONS = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
];

const toLocalDateKey = (value) => {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const weekBounds = (dateKey) => {
  const date = new Date(`${dateKey}T00:00:00`);
  const day = date.getDay();
  const start = new Date(date);
  start.setDate(date.getDate() - day);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

const canEditOrCancel = (planDate) => {
  const deadline = new Date(planDate);
  deadline.setHours(0, 0, 0, 0);
  return new Date() < deadline;
};

const MealPlanning = () => {
  const { user } = useContext(AuthContext);
  const [mealPlans, setMealPlans] = useState([]);
  const [meals, setMeals] = useState([]);
  const [selectedPlanIds, setSelectedPlanIds] = useState([]);
  const [viewMode, setViewMode] = useState('daily');
  const [focusDate, setFocusDate] = useState(toLocalDateKey(new Date()));
  const [editingPlanId, setEditingPlanId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    mealId: '',
    date: toLocalDateKey(new Date()),
    mealTime: 'lunch',
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const clearFeedback = () => {
    setError('');
    setSuccess('');
  };

  const fetchData = async () => {
    try {
      const [mealPlansResponse, mealsResponse] = await Promise.all([
        api.getMealPlans(),
        api.getMeals(),
      ]);

      setMealPlans(Array.isArray(mealPlansResponse.data) ? mealPlansResponse.data : []);
      setMeals(Array.isArray(mealsResponse.data) ? mealsResponse.data : []);
    } catch (fetchError) {
      console.error('Failed to fetch meal planning data', fetchError);
      setError('Failed to load meal planning data. Please refresh and try again.');
    }
  };

  const filteredPlans = useMemo(() => {
    if (viewMode === 'daily') {
      return mealPlans.filter((plan) => toLocalDateKey(plan.date) === focusDate);
    }

    const { start, end } = weekBounds(focusDate);
    return mealPlans.filter((plan) => {
      const planDate = new Date(plan.date);
      return planDate >= start && planDate <= end;
    });
  }, [mealPlans, viewMode, focusDate]);

  const groupedByDay = useMemo(() => {
    return filteredPlans.reduce((groups, plan) => {
      const key = toLocalDateKey(plan.date);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(plan);
      return groups;
    }, {});
  }, [filteredPlans]);

  const handleCreate = async (e) => {
    e.preventDefault();

    if (!formData.mealId || !formData.date) {
      setError('Please select meal, date, and time slot.');
      return;
    }

    try {
      setSubmitting(true);
      clearFeedback();

      if (editingPlanId) {
        await api.updateMealPlan(editingPlanId, {
          mealId: formData.mealId,
          date: formData.date,
          mealTime: formData.mealTime,
        });
        setSuccess('Meal plan updated successfully.');
      } else {
        await api.createMealPlan({
          mealId: formData.mealId,
          date: formData.date,
          mealTime: formData.mealTime,
        });
        setSuccess('Meal plan added successfully.');
      }

      setEditingPlanId('');
      setFormData({ mealId: '', date: formData.date, mealTime: 'lunch' });
      setFocusDate(formData.date);
      await fetchData();
    } catch (submitError) {
      console.error('Failed to save meal plan', submitError);
      setError('Failed to save meal plan. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (plan) => {
    if (!canEditOrCancel(plan.date) || plan.status !== 'planned') {
      setError('This meal plan cannot be edited after deadline or after confirmation.');
      return;
    }

    clearFeedback();
    setEditingPlanId(plan._id);
    setFormData({
      mealId: plan.mealId?._id || '',
      date: toLocalDateKey(plan.date),
      mealTime: plan.mealTime || 'lunch',
    });
  };

  const handleCancelEdit = () => {
    setEditingPlanId('');
    setFormData({ mealId: '', date: focusDate, mealTime: 'lunch' });
    clearFeedback();
  };

  const handleCancelPlan = async (plan) => {
    if (!canEditOrCancel(plan.date) || plan.status !== 'planned') {
      setError('This meal plan cannot be cancelled after deadline or after confirmation.');
      return;
    }

    try {
      clearFeedback();
      await api.updateMealPlan(plan._id, { status: 'cancelled' });
      setSuccess('Meal plan cancelled.');
      setSelectedPlanIds((current) => current.filter((id) => id !== plan._id));
      await fetchData();
    } catch (cancelError) {
      console.error('Failed to cancel meal plan', cancelError);
      setError('Failed to cancel meal plan. Please try again.');
    }
  };

  const toggleSelectPlan = (planId) => {
    setSelectedPlanIds((current) => {
      if (current.includes(planId)) {
        return current.filter((id) => id !== planId);
      }
      return [...current, planId];
    });
  };

  const handleConfirmSelected = async () => {
    const selectedPlans = mealPlans.filter((plan) => selectedPlanIds.includes(plan._id));
    const eligiblePlans = selectedPlans.filter((plan) => plan.status === 'planned' && plan.mealId?._id);

    if (eligiblePlans.length === 0) {
      setError('Select at least one planned meal to confirm for order processing.');
      return;
    }

    try {
      setConfirming(true);
      clearFeedback();

      for (const plan of eligiblePlans) {
        await api.createOrder({ mealId: plan.mealId._id, quantity: 1 });
        await api.updateMealPlan(plan._id, { status: 'confirmed' });
      }

      setSuccess(`${eligiblePlans.length} meal plan(s) confirmed and sent to order processing.`);
      setSelectedPlanIds([]);
      await fetchData();
    } catch (confirmError) {
      console.error('Failed to confirm plans', confirmError);
      setError('Some plans could not be confirmed. Please try again.');
    } finally {
      setConfirming(false);
    }
  };

  if (!user) return <div className="container mt-5"><p>Please login</p></div>;

  return (
    <div className="container mt-4 planning-page-wrap">
      <h1 className="text-center mb-4 planning-title">Meal Planning</h1>
      <p className="planning-subtitle text-center mb-4">
        Plan meals by date and time, update or cancel before deadline, and confirm plans for order processing.
      </p>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="card planning-card">
            <div className="card-header planning-card-header">
              <h3>{editingPlanId ? 'Update Meal Plan' : 'Create Meal Plan'}</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleCreate}>
                <div className="mb-3 row g-3">
                  <div className="col-md-6">
                  <label htmlFor="meal" className="form-label">Select Meal</label>
                  <select
                    className="form-select planning-input"
                    id="meal"
                    value={formData.mealId}
                    onChange={(e) => setFormData((prev) => ({ ...prev, mealId: e.target.value }))}
                    required
                  >
                    <option value="">Select Meal</option>
                    {Array.isArray(meals) && meals.filter((meal) => meal && meal._id).map((meal) => (
                      <option key={meal._id} value={meal._id}>{meal.name} - LKR {meal.price}</option>
                    ))}
                  </select>
                </div>
                  <div className="col-md-3">
                  <label htmlFor="date" className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control planning-input"
                    id="date"
                    value={formData.date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                    required
                  />
                </div>
                  <div className="col-md-3">
                    <label htmlFor="mealTime" className="form-label">Time</label>
                    <select
                      className="form-select planning-input"
                      id="mealTime"
                      value={formData.mealTime}
                      onChange={(e) => setFormData((prev) => ({ ...prev, mealTime: e.target.value }))}
                    >
                      {TIME_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn planning-primary-btn flex-grow-1" disabled={submitting}>
                    {submitting ? 'Saving...' : editingPlanId ? 'Update Plan' : 'Add to Plan'}
                  </button>
                  {editingPlanId && (
                    <button type="button" className="btn planning-secondary-btn" onClick={handleCancelEdit}>
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-5 mt-4 mt-lg-0">
          <div className="card planning-card h-100">
            <div className="card-header planning-card-header">
              <h3>Available Meals</h3>
            </div>
            <div className="card-body planning-meals-scroll">
              {meals.length === 0 && <p className="text-muted mb-0">No meals available.</p>}
              {meals.map((meal) => (
                <div key={meal._id} className="planning-meal-row">
                  <div>
                    <strong>{meal.name}</strong>
                    <p className="mb-0 text-muted small">{meal.category}</p>
                  </div>
                  <span className="planning-price">LKR {meal.price}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="planning-toolbar mt-4">
        <div className="d-flex gap-2 align-items-center flex-wrap">
          <label htmlFor="viewMode" className="mb-0 fw-semibold">View</label>
          <select
            id="viewMode"
            className="form-select planning-input planning-toolbar-select"
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value)}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
          <input
            type="date"
            className="form-control planning-input planning-toolbar-date"
            value={focusDate}
            onChange={(e) => setFocusDate(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn planning-success-btn"
          disabled={confirming}
          onClick={handleConfirmSelected}
        >
          {confirming ? 'Confirming...' : `Confirm Selected (${selectedPlanIds.length})`}
        </button>
      </div>

      <div className="row mt-3">
        {Object.keys(groupedByDay).length > 0 ? (
          Object.keys(groupedByDay)
            .sort()
            .map((dayKey) => (
              <div key={dayKey} className="col-12 mb-3">
                <h5 className="planning-day-title">{new Date(`${dayKey}T00:00:00`).toLocaleDateString()}</h5>
                <div className="row">
                  {groupedByDay[dayKey].map((plan) => (
                    <div key={plan._id} className="col-md-6 col-lg-4 mb-3">
                      <div className="card planning-item-card h-100">
                        <div className="card-body d-flex flex-column">
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <h5 className="card-title mb-1">{plan.mealId ? plan.mealId.name : 'Meal Unavailable'}</h5>
                            <input
                              type="checkbox"
                              className="form-check-input planning-checkbox"
                              checked={selectedPlanIds.includes(plan._id)}
                              disabled={plan.status !== 'planned'}
                              onChange={() => toggleSelectPlan(plan._id)}
                              aria-label="Select plan"
                            />
                          </div>
                          <p className="card-text mb-1">Time: {(plan.mealTime || 'lunch').toUpperCase()}</p>
                          <p className="card-text mb-2">Status: <span className={`planning-status planning-status-${plan.status || 'planned'}`}>{plan.status || 'planned'}</span></p>
                          {!canEditOrCancel(plan.date) && plan.status === 'planned' && (
                            <p className="small text-danger mb-2">Edit/cancel deadline passed.</p>
                          )}
                          <div className="mt-auto d-flex gap-2 flex-wrap">
                            <button
                              type="button"
                              className="btn planning-edit-btn"
                              onClick={() => handleStartEdit(plan)}
                              disabled={!canEditOrCancel(plan.date) || plan.status !== 'planned'}
                            >
                              Update
                            </button>
                            <button
                              type="button"
                              className="btn planning-danger-btn"
                              onClick={() => handleCancelPlan(plan)}
                              disabled={!canEditOrCancel(plan.date) || plan.status !== 'planned'}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
        ) : (
          <div className="col-12">
            <p className="text-center text-muted">No meal plans found for this {viewMode} view.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MealPlanning;