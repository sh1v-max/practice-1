// "Show as table": the same numbers as the chart, as a real table.
// For screen readers, for colour-blind users, and for anyone who wants exact values.
// <details> opens and closes with no JavaScript and works with the keyboard.

interface Column {
  label: string
}

export function DataTableToggle({ caption, columns, rows }: { caption: string; columns: Column[]; rows: (string | number)[][] }) {
  return (
    <details className="data-table">
      <summary>Show as table</summary>
      <div className="data-table__scroll">
        <table>
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.label} scope="col">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
