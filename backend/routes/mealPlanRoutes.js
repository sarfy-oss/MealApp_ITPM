const express = require('express');
const {
  getMealPlans,
  createMealPlan,
  updateMealPlan,
  deleteMealPlan,
  getAllMealPlans,
} = require('../controllers/mealPlanController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').get(protect, getMealPlans).post(protect, createMealPlan);
router.route('/admin/all').get(protect, getAllMealPlans);
router.route('/:id').put(protect, updateMealPlan).delete(protect, deleteMealPlan);

module.exports = router;