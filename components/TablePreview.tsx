import React from 'react';
import { RowData } from '../types';

interface TablePreviewProps {
  data: RowData[];
  columns: string[];
  title: string;
  highlightColumn?: string | null;
  maxHeight?: string;
}

export const TablePreview: React.FC<TablePreviewProps> = ({ 
  data, 
  columns, 
  title, 
  highlightColumn,
  maxHeight = "max-h-64"
}) => {
  if (!data || data.length === 0) {
    return (
      <div className="border border-dashed border-gray-300 rounded-lg p-6 text-center text-gray-500 bg-gray-50">
        No data available for {title}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-gray-700">{title}</h3>
        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
          {data.length} rows
        </span>
      </div>
      <div className={`overflow-auto ${maxHeight} border rounded-md shadow-sm bg-white`}>
        <table className="min-w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0 z-10 shadow-sm">
            <tr>
              {columns.map((col) => (
                <th 
                  key={col} 
                  scope="col" 
                  className={`px-4 py-3 whitespace-nowrap ${col === highlightColumn ? 'bg-blue-50 text-blue-700' : ''}`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, 100).map((row, idx) => (
              <tr key={idx} className="bg-white border-b hover:bg-gray-50">
                {columns.map((col) => (
                  <td 
                    key={`${idx}-${col}`} 
                    className={`px-4 py-2 whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px] ${col === highlightColumn ? 'bg-blue-50/30' : ''}`}
                    title={String(row[col])}
                  >
                    {String(row[col] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
            {data.length > 100 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-2 text-center text-gray-400 italic">
                  Showing first 100 of {data.length} rows...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};