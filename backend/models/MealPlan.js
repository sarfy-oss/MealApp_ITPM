const mongoose = require('mongoose');

const mealPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  mealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meal',
    required: true,
  },
  date: {
    type: Date,
    required: true,
  },
  mealTime: {
    type: String,
    enum: ['breakfast', 'lunch', 'dinner'],
    default: 'lunch',
  },
  status: {
    type: String,
    enum: ['planned', 'confirmed', 'cancelled'],
    default: 'planned',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('MealPlan', mealPlanSchema);