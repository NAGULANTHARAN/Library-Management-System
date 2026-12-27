const Settings = require('../models/Settings');

const getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne({ key: 'default_settings' });
    if (!settings) {
      settings = await Settings.create({ key: 'default_settings' });
    }
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOneAndUpdate(
      { key: 'default_settings' },
      { $set: req.body },
      { new: true, upsert: true }
    );
    res.status(200).json({
      success: true,
      message: 'Library settings updated successfully',
      data: settings
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings
};
