const MealPlan = require('../models/MealPlan');

// @desc    Get user meal plans
// @route   GET /api/mealplans
// @access  Private
const getMealPlans = async (req, res) => {
  const mealPlans = await MealPlan.find({ userId: req.user._id }).populate('mealId');
  res.json(mealPlans);
};

// @desc    Create a meal plan
// @route   POST /api/mealplans
// @access  Private
const createMealPlan = async (req, res) => {
  const { mealId, date } = req.body;

  const mealPlan = new MealPlan({
    userId: req.user._id,
    mealId,
    date,
  });

  const createdMealPlan = await mealPlan.save();
  res.status(201).json(createdMealPlan);
};

// @desc    Update a meal plan
// @route   PUT /api/mealplans/:id
// @access  Private
const updateMealPlan = async (req, res) => {
  const { mealId, date } = req.body;

  const mealPlan = await MealPlan.findById(req.params.id);

  if (mealPlan && mealPlan.userId.toString() === req.user._id.toString()) {
    mealPlan.mealId = mealId;
    mealPlan.date = date;

    const updatedMealPlan = await mealPlan.save();
    res.json(updatedMealPlan);
  } else {
    res.status(404).json({ message: 'Meal plan not found' });
  }
};

// @desc    Delete a meal plan
// @route   DELETE /api/mealplans/:id
// @access  Private
const deleteMealPlan = async (req, res) => {
  const mealPlan = await MealPlan.findById(req.params.id);

  if (mealPlan && mealPlan.userId.toString() === req.user._id.toString()) {
    await mealPlan.remove();
    res.json({ message: 'Meal plan removed' });
  } else {
    res.status(404).json({ message: 'Meal plan not found' });
  }
};

module.exports = {
  getMealPlans,
  createMealPlan,
  updateMealPlan,
  deleteMealPlan,
};