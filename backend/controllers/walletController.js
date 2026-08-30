const Freelancer = require("../models/Freelancer");
const Client = require("../models/Client");

// @desc    Get current wallet balance
// @route   GET /api/wallet/balance
// @access  Private
const getWalletBalance = async (req, res) => {
  try {
    const userModel = req.user.role === "client" ? Client : Freelancer;
    const user = await userModel.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ balance: user.walletBalance || 0 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Deposit funds (Simulation)
// @route   POST /api/wallet/deposit
// @access  Private
const depositFunds = async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Invalid deposit amount" });
  }

  try {
    const userModel = req.user.role === "client" ? Client : Freelancer;
    const user = await userModel.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.walletBalance = (user.walletBalance || 0) + Number(amount);
    await user.save();

    res.json({ message: "Funds deposited successfully", balance: user.walletBalance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Withdraw funds (Simulation)
// @route   POST /api/wallet/withdraw
// @access  Private
const withdrawFunds = async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Invalid withdrawal amount" });
  }

  try {
    const userModel = req.user.role === "client" ? Client : Freelancer;
    const user = await userModel.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.walletBalance < amount) {
      return res.status(400).json({ message: "Insufficient funds" });
    }

    user.walletBalance -= Number(amount);
    await user.save();

    res.json({ message: "Funds withdrawn successfully", balance: user.walletBalance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getWalletBalance, depositFunds, withdrawFunds };
