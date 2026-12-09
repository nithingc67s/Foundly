import { Item } from '../items/item.model.js';
import { Claim } from '../claims/claim.model.js';
import { PlatformMetric } from './platformMetric.model.js';
import { CLAIM_STATUSES, ITEM_CATEGORIES, ITEM_STATUSES, REPORT_TYPES } from '../../utils/constants.js';

export async function getPublicAnalytics() {
  const [statusAgg, categoryAgg, activeClaims] = await Promise.all([
    Item.aggregate([
      { $match: { isFlaggedSpam: { $ne: true } } },
      {
        $group: {
          _id: { reportType: '$reportType', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]),
    Item.aggregate([
      {
        $match: {
          isFlaggedSpam: { $ne: true },
          status: { $ne: ITEM_STATUSES.ARCHIVED },
        },
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
    ]),
    Claim.countDocuments({
      claimStatus: { $in: [CLAIM_STATUSES.SUBMITTED, CLAIM_STATUSES.UNDER_REVIEW] },
    }),
  ]);

  let activeLostReports = 0;
  let activeFoundReports = 0;
  let successfullyReturned = 0;
  let archivedReports = 0;
  let totalLostReports = 0;
  let totalFoundReports = 0;

  for (const row of statusAgg) {
    const { reportType, status } = row._id;
    const count = row.count;
    if (reportType === REPORT_TYPES.LOST) totalLostReports += count;
    if (reportType === REPORT_TYPES.FOUND) totalFoundReports += count;

    if (status === ITEM_STATUSES.RETURNED) {
      successfullyReturned += count;
    } else if (status === ITEM_STATUSES.ARCHIVED) {
      archivedReports += count;
    } else {
      if (reportType === REPORT_TYPES.LOST) activeLostReports += count;
      if (reportType === REPORT_TYPES.FOUND) activeFoundReports += count;
    }
  }

  const categoryCounts = {};
  for (const cat of ITEM_CATEGORIES) {
    categoryCounts[cat] = 0;
  }
  for (const row of categoryAgg) {
    if (row._id) {
      categoryCounts[row._id] = row.count;
    }
  }

  await PlatformMetric.findOneAndUpdate(
    { key: 'global' },
    {
      totalLostReports,
      totalFoundReports,
      successfulReturns: successfullyReturned,
      activeClaims,
      archivedReports,
      computedAt: new Date(),
    },
    { upsert: true }
  ).catch(() => {});

  return {
    activeLostReports,
    activeFoundReports,
    successfullyReturned,
    totalLostReports,
    totalFoundReports,
    activeClaims,
    archivedReports,
    categoryCounts,
  };
}
