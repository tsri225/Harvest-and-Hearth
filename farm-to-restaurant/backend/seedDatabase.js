const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { faker } = require('@faker-js/faker');

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: String,
});
const produceSchema = new mongoose.Schema({
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  quantity: Number,
  price: Number,
  description: String,
  imageUrl: String,
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model('User', userSchema);
const Produce = mongoose.model('Produce', produceSchema);

mongoose.connect('mongodb://localhost:27017/farmtorestaurant', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

(async () => {
  try {
    await User.deleteMany({});
    await Produce.deleteMany({});

    // Create 10 farmers
    const farmers = [];
    for (let i = 0; i < 10; i++) {
      const farmer = new User({
        name: faker.name.fullName(),
        email: faker.internet.email(),
        password: await bcrypt.hash('password123', 10),
        role: 'farmer',
      });
      await farmer.save();
      farmers.push(farmer);
    }

    const produceNames = [
      'Carrots', 'Tomatoes', 'Green Beans', 'Lettuce', 'Potatoes',
      'Onions', 'Cucumbers', 'Bell Peppers', 'Strawberries', 'Apples'
    ];

    const imageUrls = [
      'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce',
      'https://images.unsplash.com/photo-1506806732259-39c2d0268443',
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb',
      'https://images.unsplash.com/photo-1574226516831-e1dff420e7c8',
      'https://images.unsplash.com/photo-1582515073490-d7c814ebc3b9',
      'https://images.unsplash.com/photo-1542444459-db682e6c22d9',
      'https://images.unsplash.com/photo-1567306301408-9b74779a11af',
      'https://images.unsplash.com/photo-1498837167922-ddd27525d352',
      'https://images.unsplash.com/photo-1473093226795-af9932fe5856',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd',
    ];

    for (let i = 0; i < 100; i++) {
      const nameIndex = Math.floor(Math.random() * produceNames.length);
      const farmerIndex = Math.floor(Math.random() * farmers.length);
      const produce = new Produce({
        farmerId: farmers[farmerIndex]._id,
        name: produceNames[nameIndex],
        quantity: faker.datatype.number({ min: 10, max: 500 }),
        price: faker.datatype.number({ min: 1, max: 10, precision: 0.1 }),
        description: faker.lorem.sentence(),
        imageUrl: imageUrls[nameIndex],
      });
      await produce.save();
    }

    console.log('Seeded 10 farmers and 100 produce items');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
