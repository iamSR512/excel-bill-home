const express = require('express');
const Client = require('../models/Client');
const router = express.Router();

// Get all clients
router.get('/', async (req, res) => {
  try {
    const clients = await Client.find().populate('registeredBy', 'name email').sort({ registrationDate: -1 });
    res.json({ 
      success: true,
      clients 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch clients', 
      error: error.message 
    });
  }
});

// Register a new client
router.post('/register', async (req, res) => {
  try {
    const { name, address, email, phone, registeredBy } = req.body;
    
    // Check if client already exists
    const existingClient = await Client.findOne({ 
      name: name.trim(), 
      address: address.trim() 
    });
    
    if (existingClient) {
      return res.status(400).json({ 
        success: false,
        message: 'Client already registered with this name and address' 
      });
    }
    
    const client = new Client({
      name: name.trim(),
      address: address.trim(),
      email: email || '',
      phone: phone || '',
      registeredBy
    });
    
    await client.save();
    await client.populate('registeredBy', 'name email');
    
    res.status(201).json({ 
      success: true,
      message: 'Client registered successfully',
      client 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Client registration failed', 
      error: error.message 
    });
  }
});

// Check if a client is already registered
router.post('/check', async (req, res) => {
  try {
    const { name, address } = req.body;
    
    const client = await Client.findOne({ 
      name: name.trim(), 
      address: address.trim() 
    });
    
    res.json({ 
      success: true,
      isRegistered: !!client,
      client 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Failed to check client', 
      error: error.message 
    });
  }
});

module.exports = router;