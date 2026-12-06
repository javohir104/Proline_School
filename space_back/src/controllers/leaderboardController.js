const leaderboardService = require('../services').leaderboardService;
const asyncHandler = require('../utils/asyncHandler');

exports.getLeaderboard = asyncHandler(async (req, res) => {
  const data = await leaderboardService.getTop(req.query);
  res.status(200).json({ success: true, leaderboard: data });
});
