function RiskBadge({ level }) {
  const styles = {
    SAFE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    MEDIUM: 'bg-amber-100 text-amber-800 border-amber-200',
    HIGH: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  return (
    <span className={`rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${styles[level] || styles.SAFE}`}>
      {level || 'SAFE'}
    </span>
  );
}

export default RiskBadge;
