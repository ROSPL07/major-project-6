import express from 'express';
import Medicine from '../models/Medicine.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Mock medicine data for search functionality
const mockMedicineData = {
  'aspirin': {
    id: 'med001',
    name: 'Aspirin',
    description: 'Common pain reliever and fever reducer. Also used as a blood thinner.',
    dosage: '325-650 mg every 4-6 hours as needed',
    sideEffects: ['Stomach upset', 'Heartburn', 'Nausea', 'Stomach bleeding'],
    warnings: ['Do not use if allergic to NSAIDs', 'Consult doctor if you have stomach problems or bleeding disorders'],
    interactions: ['Blood thinners', 'Other NSAIDs', 'Corticosteroids'],
    rxcui: '1191'
  },
  'ibuprofen': {
    id: 'med002',
    name: 'Ibuprofen',
    description: 'Nonsteroidal anti-inflammatory drug (NSAID) used to reduce fever and treat pain or inflammation.',
    dosage: '200-400 mg every 4-6 hours as needed',
    sideEffects: ['Stomach upset', 'Heartburn', 'Dizziness', 'Mild headache'],
    warnings: ['Do not use if allergic to NSAIDs', 'Avoid if you have heart disease or high blood pressure'],
    interactions: ['Blood thinners', 'ACE inhibitors', 'Diuretics', 'Other NSAIDs'],
    rxcui: '5640'
  },
  'paracetamol': {
    id: 'med003',
    name: 'Paracetamol',
    description: 'Also known as Acetaminophen. Used to treat pain and reduce fever.',
    dosage: '500-1000 mg every 4-6 hours as needed, not exceeding 4000 mg per day',
    sideEffects: ['Rare side effects with normal dosage', 'Liver damage with overdose'],
    warnings: ['Do not exceed recommended dose', 'Avoid alcohol when taking this medication'],
    interactions: ['Warfarin', 'Alcohol', 'Liver medications'],
    rxcui: '161'
  }
};

// Additional medicine data
const additionalMedicineData = {
  "aspirin": {
    name: "Aspirin",
    purpose: "Pain reliever, fever reducer, anti-inflammatory",
    howToUse: "Take with food or milk to prevent stomach upset",
    dosage: "Adults: 325-650 mg every 4-6 hours as needed",
    sideEffects: "Stomach upset, heartburn, nausea, vomiting, stomach bleeding",
    whenNotToUse: "Allergy to aspirin, bleeding disorders, stomach ulcers",
    precautions: "Consult doctor if pregnant, breastfeeding, or have asthma",
    ingredients: "Acetylsalicylic acid"
  },
  "ibuprofen": {
    name: "Ibuprofen",
    purpose: "Pain reliever, fever reducer, anti-inflammatory",
    howToUse: "Take with food or milk to prevent stomach upset",
    dosage: "Adults: 200-400 mg every 4-6 hours as needed",
    sideEffects: "Stomach upset, heartburn, dizziness, mild headache",
    whenNotToUse: "Heart problems, high blood pressure, kidney disease",
    precautions: "Not recommended during pregnancy, especially third trimester",
    ingredients: "Ibuprofen"
  },
  "paracetamol": {
    name: "Paracetamol",
    purpose: "Pain reliever, fever reducer",
    howToUse: "Take as directed, with or without food",
    dosage: "Adults: 500-1000 mg every 4-6 hours as needed",
    sideEffects: "Rarely causes side effects when used as directed",
    whenNotToUse: "Liver disease, alcohol dependency",
    precautions: "Do not exceed recommended dose",
    ingredients: "Acetaminophen"
  }
};

// @desc    Get all medicines for a user
// @route   GET /api/medicines
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const medicines = await Medicine.find({ userId: req.user._id });
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Create a new medicine
// @route   POST /api/medicines
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { name, dose, times, details } = req.body;

    const medicine = await Medicine.create({
      name,
      dose,
      times,
      details,
      userId: req.user._id
    });

    res.status(201).json(medicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc    Update medicine details
// @route   PUT /api/medicines/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    // Check if medicine belongs to user
    if (medicine.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const updatedMedicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json(updatedMedicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc    Toggle medicine acceptance
// @route   PUT /api/medicines/:id/toggle-accept
// @access  Private
router.put('/:id/toggle-accept', protect, async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    // Check if medicine belongs to user
    if (medicine.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    medicine.accepted = !medicine.accepted;
    const updatedMedicine = await medicine.save();

    res.json(updatedMedicine);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc    Delete a medicine
// @route   DELETE /api/medicines/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    // Check if medicine belongs to user
    if (medicine.userId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await medicine.remove();
    res.json({ message: 'Medicine removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Search for medicine information by name
// @route   GET /api/medicines/search
// @access  Public
router.get('/search', async (req, res) => {
  try {
    const { name } = req.query;
    
    if (!name) {
      return res.status(400).json({ message: 'Please provide a medicine name' });
    }
    
    // Convert to lowercase for case-insensitive search
    const searchTerm = name.toLowerCase();
    
    // Find in mock data (in a real app, this would query an external API or database)
    let medicineInfo = null;
    
    // Check for exact matches first
    for (const [key, data] of Object.entries(mockMedicineData)) {
      if (key.toLowerCase() === searchTerm) {
        medicineInfo = data;
        break;
      }
    }
    
    // If no exact match, check for partial matches
    if (!medicineInfo) {
      for (const [key, data] of Object.entries(mockMedicineData)) {
        if (key.toLowerCase().includes(searchTerm) || 
            searchTerm.includes(key.toLowerCase())) {
          medicineInfo = data;
          break;
        }
      }
    }
    
    if (medicineInfo) {
      res.json(medicineInfo);
    } else {
      res.status(404).json({ message: `No information found for ${name}` });
    }
  } catch (error) {
    console.error('Medicine search error:', error);
    res.status(500).json({ message: 'Server error while searching for medicine' });
  }
});

export default router;