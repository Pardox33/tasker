// Two small charts with no library: a donut (SVG) and horizontal bars (CSS)

export function DonutChart({ value, total, label }) {
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const ratio = total ? value / total : 0;

    return (
        <div className="donut-wrap">
            <svg viewBox="0 0 140 140" className="donut" role="img" aria-label={label}>
                <circle className="donut-bg" cx="70" cy="70" r={radius} />
                <circle
                    className="donut-fg"
                    cx="70"
                    cy="70"
                    r={radius}
                    strokeDasharray={`${circumference * ratio} ${circumference}`}
                    transform="rotate(-90 70 70)"
                />
                <text x="70" y="78" textAnchor="middle" className="donut-text">
                    {Math.round(ratio * 100)}%
                </text>
            </svg>
            <p className="donut-label">{label}</p>
        </div>
    );
}

// data = [{ label, value, color? }]
export function BarChart({ data }) {
    const max = Math.max(...data.map((d) => d.value), 1);

    return (
        <div className="bars">
            {data.map((d) => (
                <div key={d.label} className="bar-row">
                    <span className="bar-label" title={d.label}>
                        {d.label}
                    </span>
                    <div className="bar-track">
                        <div
                            className="bar-fill"
                            style={{
                                width: `${(d.value / max) * 100}%`,
                                background: d.color || "var(--primary)",
                            }}
                        />
                    </div>
                    <span className="bar-value">{d.value}</span>
                </div>
            ))}
        </div>
    );
}
