import React, { useState } from 'react';
import {
  scanMenuVision,
  uploadMenuSpreadsheet,
  bulkImportOCRItems,
  OCRExtractedItem,
} from '../../api/menu';

interface MenuOCRModalProps {
  onClose: () => void;
  onImportComplete: () => void;
}

export const MenuOCRModal: React.FC<MenuOCRModalProps> = ({ onClose, onImportComplete }) => {
  const [importMode, setImportMode] = useState<'vision' | 'spreadsheet'>('vision');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [extractedItems, setExtractedItems] = useState<OCRExtractedItem[]>([]);
  const [step, setStep] = useState<'upload' | 'review'>('upload');

  const handleModeChange = (mode: 'vision' | 'spreadsheet') => {
    setImportMode(mode);
    setSelectedFile(null);
    setImagePreview(null);
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setError(null);
      if (importMode === 'vision' && file.type.startsWith('image/')) {
        setImagePreview(URL.createObjectURL(file));
      } else {
        setImagePreview(null);
      }
    }
  };

  const handleDownloadSampleCSV = () => {
    const csvContent =
      'Category,Item Name,Price,Veg/Non-Veg\n' +
      'Starters,Paneer Tikka,280,Veg\n' +
      'Starters,Chicken Tikka,340,Non-Veg\n' +
      'Main Course,Dal Makhani,220,Veg\n' +
      'Drinks,Masala Chai,60,Veg\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_menu.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExtractMenu = async () => {
    if (!selectedFile) return;
    setIsScanning(true);
    setError(null);

    try {
      const result =
        importMode === 'vision'
          ? await scanMenuVision(selectedFile)
          : await uploadMenuSpreadsheet(selectedFile);

      if (result.items.length === 0) {
        setError(
          importMode === 'vision'
            ? 'No menu items detected in this image. Please upload a clearer photo of the menu.'
            : 'No valid menu rows found in this spreadsheet.'
        );
      } else {
        setExtractedItems(result.items);
        setStep('review');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to process menu file.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleUpdateItem = (index: number, field: keyof OCRExtractedItem, value: any) => {
    setExtractedItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveItem = (index: number) => {
    setExtractedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddBlankItem = () => {
    setExtractedItems((prev) => [
      ...prev,
      { category: 'General', name: '', price_paise: 10000, is_veg: true, is_available: true },
    ]);
  };

  const handleConfirmImport = async () => {
    const validItems = extractedItems.filter((it) => it.name.trim().length > 0 && it.price_paise > 0);
    if (validItems.length === 0) {
      setError('Please ensure at least one valid item with a name and price.');
      return;
    }

    setIsImporting(true);
    setError(null);

    try {
      await bulkImportOCRItems(
        validItems.map((it) => ({
          category_name: it.category.trim() || 'General',
          name: it.name.trim(),
          price_paise: it.price_paise,
          is_veg: it.is_veg,
          is_available: it.is_available,
        }))
      );
      onImportComplete();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to import menu items.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-2xl bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-800 flex items-center justify-between bg-charcoal-900">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-cream-100">
              Import Menu
            </h2>
            <p className="text-[11px] text-stone-400">
              {step === 'upload'
                ? 'Choose AI Vision photo scan or bulk CSV/Excel spreadsheet upload'
                : `Review and edit ${extractedItems.length} extracted items before saving`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-200 p-2 rounded-xl border border-stone-800 text-xs font-bold min-h-[36px]"
          >
            Close
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="p-3 bg-tableBill/15 border border-tableBill/40 rounded-xl text-red-200 text-xs font-medium">
              {error}
            </div>
          )}

          {step === 'upload' ? (
            <div className="space-y-4">
              {/* Mode Switcher */}
              <div className="flex items-center bg-[#151618] border border-stone-800/80 p-1.5 rounded-full w-full">
                <button
                  type="button"
                  onClick={() => handleModeChange('vision')}
                  className={`flex-1 py-2 px-4 rounded-full text-xs font-semibold transition-all duration-200 min-h-[38px] ${
                    importMode === 'vision'
                      ? 'bg-[#B88632] text-[#141311] font-bold shadow-md'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  AI Vision Scan (Photo)
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('spreadsheet')}
                  className={`flex-1 py-2 px-4 rounded-full text-xs font-semibold transition-all duration-200 min-h-[38px] ${
                    importMode === 'spreadsheet'
                      ? 'bg-[#B88632] text-[#141311] font-bold shadow-md'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  CSV / Excel Upload
                </button>
              </div>

              {importMode === 'vision' ? (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-700 hover:border-gold-500/60 rounded-2xl p-6 sm:p-8 cursor-pointer bg-charcoal-950/60 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="Menu Preview"
                      className="max-h-60 rounded-xl object-contain shadow-lg border border-stone-800"
                    />
                  ) : (
                    <div className="text-center space-y-2">
                      <span className="text-sm font-bold text-cream-100 block">
                        Take a Photo or Upload Menu Image
                      </span>
                      <span className="text-xs text-stone-400 block">
                        Powered by Gemini Vision AI — reads any menu layout, font, or column style
                      </span>
                    </div>
                  )}
                </label>
              ) : (
                <div className="space-y-3">
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-700 hover:border-gold-500/60 rounded-2xl p-6 sm:p-8 cursor-pointer bg-charcoal-950/60 transition-colors">
                    <input
                      type="file"
                      accept=".csv,.xlsx"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <div className="text-center space-y-2">
                      <span className="text-sm font-bold text-cream-100 block">
                        {selectedFile ? selectedFile.name : 'Select .CSV or .XLSX Spreadsheet'}
                      </span>
                      <span className="text-xs text-stone-400 block">
                        Required columns: Category, Item Name, Price, Veg/Non-Veg (optional)
                      </span>
                    </div>
                  </label>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleDownloadSampleCSV}
                      className="text-xs text-gold-400 hover:text-gold-300 font-semibold underline"
                    >
                      Download Sample CSV Template
                    </button>
                  </div>
                </div>
              )}

              {selectedFile && (
                <button
                  onClick={handleExtractMenu}
                  disabled={isScanning}
                  className="w-full py-3 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 text-charcoal-950 font-bold rounded-xl text-sm min-h-[44px] shadow-lg shadow-gold-600/20 transition-all"
                >
                  {isScanning
                    ? importMode === 'vision'
                      ? 'Analyzing Menu with Gemini AI...'
                      : 'Parsing Spreadsheet...'
                    : importMode === 'vision'
                    ? 'Extract Menu with AI'
                    : 'Parse Spreadsheet'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                  Extracted Dishes ({extractedItems.length})
                </span>
                <button
                  onClick={handleAddBlankItem}
                  className="text-xs font-semibold text-gold-400 hover:text-gold-300 border border-gold-500/30 px-2.5 py-1 rounded-lg"
                >
                  + Add Row
                </button>
              </div>

              <div className="space-y-2.5">
                {extractedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-charcoal-950/70 border border-stone-800 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={item.category}
                        onChange={(e) => handleUpdateItem(idx, 'category', e.target.value)}
                        placeholder="Category"
                        className="w-full px-2.5 py-1.5 bg-stone-900 border border-stone-700 rounded-lg text-cream-100 text-xs min-h-[36px]"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => handleUpdateItem(idx, 'name', e.target.value)}
                        placeholder="Dish Name"
                        className="w-full px-2.5 py-1.5 bg-stone-900 border border-stone-700 rounded-lg text-cream-100 text-xs font-semibold min-h-[36px]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        step="0.01"
                        value={(item.price_paise / 100).toFixed(2)}
                        onChange={(e) =>
                          handleUpdateItem(idx, 'price_paise', Math.round(Number(e.target.value) * 100))
                        }
                        className="w-full px-2.5 py-1.5 bg-stone-900 border border-stone-700 rounded-lg text-cream-100 text-xs min-h-[36px]"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUpdateItem(idx, 'is_veg', !item.is_veg)}
                        className={`px-2 py-1 rounded text-[10px] font-bold border min-h-[32px] ${
                          item.is_veg
                            ? 'bg-olive-600/20 text-olive-300 border-olive-500/40'
                            : 'bg-tableBill/20 text-red-300 border-tableBill/40'
                        }`}
                      >
                        {item.is_veg ? 'VEG' : 'NON-VEG'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-stone-500 hover:text-red-400 p-1 text-xs"
                        title="Remove item"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step === 'review' && (
          <div className="px-5 py-4 border-t border-stone-800 bg-charcoal-900 flex items-center justify-between gap-3">
            <button
              onClick={() => setStep('upload')}
              className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold rounded-xl min-h-[42px]"
            >
              Back
            </button>
            <button
              onClick={handleConfirmImport}
              disabled={isImporting}
              className="flex-1 py-2.5 bg-gold-600 hover:bg-gold-500 disabled:opacity-50 text-charcoal-950 font-bold text-sm rounded-xl min-h-[42px] shadow-lg shadow-gold-600/20 transition-all"
            >
              {isImporting
                ? 'Importing to Menu...'
                : `Import ${extractedItems.length} Dishes to Menu`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
