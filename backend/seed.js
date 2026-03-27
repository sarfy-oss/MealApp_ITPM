const mongoose = require('mongoose');
const User = require('./models/User');
const Meal = require('./models/Meal');
require('dotenv').config();

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected');
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
};

const seedData = async () => {
  await connectDB();

  // Create admin user
  const admin = new User({
    name: 'Admin',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
  });
  await admin.save();

  // Create sample meals
  const meals = [
    {
      name: 'Chicken Sandwich',
      category: 'Lunch',
      price: 8.99,
      description: 'Grilled chicken sandwich with lettuce and tomato',
    },
    {
      name: 'Caesar Salad',
      category: 'Lunch',
      price: 6.99,
      description: 'Fresh salad with caesar dressing',
    },
    {
      name: 'Pasta Alfredo',
      category: 'Dinner',
      price: 10.99,
      description: 'Creamy pasta with alfredo sauce',
    },
    {
      name: 'Fruit Bowl',
      category: 'Breakfast',
      price: 4.99,
      description: 'Assorted fresh fruits',
    },
  ];

  await Meal.insertMany(meals);

  console.log('Sample data seeded');
  process.exit();
};

seedData();