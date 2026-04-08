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
  const { mealId, date, mealTime } = req.body;

  const mealPlan = new MealPlan({
    userId: req.user._id,
    mealId,
    date,
    mealTime: mealTime || 'lunch',
  });

  const createdMealPlan = await mealPlan.save();
  res.status(201).json(createdMealPlan);
};

// @desc    Update a meal plan
// @route   PUT /api/mealplans/:id
// @access  Private
const updateMealPlan = async (req, res) => {
  const { mealId, date, mealTime, status } = req.body;

  const mealPlan = await MealPlan.findById(req.params.id);

  if (mealPlan && mealPlan.userId.toString() === req.user._id.toString()) {
    if (mealId) {
      mealPlan.mealId = mealId;
    }

    if (date) {
      mealPlan.date = date;
    }

    if (mealTime) {
      mealPlan.mealTime = mealTime;
    }

    if (status) {
      mealPlan.status = status;
    }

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

// @desc    Get all meal plans (Admin only)
// @route   GET /api/mealplans/admin/all
// @access  Private/Admin
const getAllMealPlans = async (req, res) => {
  try {
    const mealPlans = await MealPlan.find()
      .populate('mealId')
      .populate('userId', 'name email');
    res.json(mealPlans);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching meal plans' });
  }
};

module.exports = {
  getMealPlans,
  createMealPlan,
  updateMealPlan,
  deleteMealPlan,
  getAllMealPlans,
};