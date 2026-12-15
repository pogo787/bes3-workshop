// Presentation only. Only an explicit engine verdict can confirm a step.
(function (root) {
  'use strict';
  function outcome(result) {
    if (!result) return 'Skipped';
    if (result.applied === true) return 'Verified';
    if (result.declined) return 'Declined';
    if (result.interrupted && result.transmitted) return 'Unverified';
    if (result.blocked || result.sessionChanged) return 'Blocked';
    return 'Unverified';
  }

  function review(plan, results) {
    const rows = plan.map((item, index) => {
      const result = results[index];
      const status = outcome(result);
      const note = status === 'Unverified'
        ? result.reason || result.error || (result.acked
          ? 'Acknowledged without a matching read-back.'
          : 'Application unknown. Check the bike before trying again.')
        : status === 'Blocked' || status === 'Declined' ? result.reason || result.error || 'Nothing sent.' : '';
      return {
        label: item.label, status, note,
        before: item.current ?? result?.before ?? '–',
        requested: item.intended,
        after: item.serviceReadback ?? result?.after ?? '–',
      };
    });
    const verified = rows.filter(row => row.status === 'Verified').length;
    const skipped = rows.filter(row => row.status === 'Skipped').length;
    return { rows, verified, skipped, total: rows.length };
  }
  root.Bes3WriteReview = { review, outcome };
})(window);
