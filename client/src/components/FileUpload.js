import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { useAuth } from '../context/AuthContext';

const FileUpload = ({ onDataProcessed }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();
  const [processedData, setProcessedData] = useState(null);

  // কম্পোনেন্ট লোড হলে localStorage থেকে ডেটা লোড করুন
  useEffect(() => {
    const savedData = localStorage.getItem('processedExcelData');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setProcessedData(parsedData);
        if (onDataProcessed) {
          onDataProcessed(parsedData.items, parsedData.grandTotal);
        }
      } catch (error) {
        console.error('Error parsing saved data:', error);
        localStorage.removeItem('processedExcelData');
      }
    }
  }, [onDataProcessed]);

  const handleFileChange = (event) => {
    setSelectedFile(event.target.files[0]);
  };

  const processExcelFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          
          // Convert worksheet to JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          
          const items = [];
          
          // Find the starting row (header row)
          let startRow = 0;
          for (let i = 0; i < jsonData.length; i++) {
            if (jsonData[i][0] === "NO" || jsonData[i][0] === 1 || jsonData[i][0] === "1") {
              startRow = i;
              break;
            }
          }
          
          // Process each row starting from the data rows
          for (let row = startRow + 1; row < jsonData.length; row++) {
            const rowData = jsonData[row];
            
            // Skip empty rows
            if (!rowData || rowData.length === 0) continue;
            
            // Extract data from all columns based on Excel structure
            const no = rowData[0] || ''; // A column (NO)
            const awbNo = rowData[1] || ''; // B column (AWB NO)
            const shipper = rowData[2] || ''; // C column (SHIPPER)
            const shipperAddress = rowData[3] || ''; // D column (SHIPPER ADDRESS)
            const consignee = rowData[4] || ''; // E column (CONSIGNEE)
            const dest = rowData[5] || ''; // F column (DEST)
            const cneeAddress = rowData[6] || ''; // G column (CNEE ADDRESS)
            const nop = rowData[7] || ''; // H column (NOP)
            const wt = rowData[8] || ''; // I column (WT)
            const dsct = rowData[9] || ''; // J column (DSCT)
            const cod = rowData[10] || ''; // K column (COD)
            const val = rowData[11] || ''; // L column (VAL)
            const binVat = rowData[12] || ''; // M column (BIN/VAT)
            
            // Parse amount (handle string values like "USD1.50")
            let amount = 0;
            if (typeof val === 'string') {
              // Extract numeric value from strings like "USD1.50"
              const numericValue = val.replace(/[^\d.]/g, '');
              amount = parseFloat(numericValue) || 0;
            } else {
              amount = parseFloat(val) || 0;
            }
            
            // If we have valid data, add to items
            if (consignee && amount > 0) {
              items.push({
                id: no || row + 1,
                awbNo: awbNo.toString(),
                shipper: shipper.toString().trim(),
                shipperAddress: shipperAddress.toString().trim(),
                dest: dest.toString().trim(),
                customerName: consignee.toString().trim(),
                cneeAddress: cneeAddress.toString().trim(),
                nop: nop.toString(),
                wt: wt.toString(),
                product: dsct.toString().trim(),
                cod: cod.toString(),
                val: val.toString(),
                binVat: binVat.toString(),
                price: amount,
                quantity: 1,
                discount: 0,
                total: amount
              });
            }
          }
          
          console.log('Processed Items:', items);
          
          if (items.length === 0) {
            throw new Error('ফাইলে কোনো valid ডেটা পাওয়া যায়নি। দয়া করে ফাইল format চেক করুন।');
          }

          const grandTotal = items.reduce((sum, item) => sum + item.total, 0);
          
          resolve({ items, grandTotal });
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = (error) => reject(error);
      reader.readAsArrayBuffer(file);
    });
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('দয়া করে একটি ফাইল নির্বাচন করুন');
      return;
    }

    setUploading(true);
    
    try {
      const result = await processExcelFile(selectedFile);
      
      if (result.items.length === 0) {
        alert('ফাইলে কোনো valid ডেটা পাওয়া যায়নি। দয়া করে ফাইল format চেক করুন।');
        return;
      }
      
      // ডেটা state এবং localStorage এ সংরক্ষণ করুন
      setProcessedData(result);
      localStorage.setItem('processedExcelData', JSON.stringify(result));
      
      onDataProcessed(result.items, result.grandTotal);
      alert('ফাইল সফলভাবে প্রসেস করা হয়েছে! ' + result.items.length + 'টি আইটেম পাওয়া গেছে।');
    } catch (error) {
      console.error('File processing error:', error);
      alert('ফাইল প্রসেসিং ব্যর্থ হয়েছে: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const clearData = () => {
    setProcessedData(null);
    setSelectedFile(null);
    localStorage.removeItem('processedExcelData');
    if (onDataProcessed) {
      onDataProcessed([], 0);
    }
    alert('ডেটা সাফ করা হয়েছে।');
  };

  return (
    <div className="card">
      <h3>এক্সেল ফাইল আপলোড</h3>
      
      {processedData && (
        <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: '#e7f4e4', borderRadius: '5px' }}>
          <h4>✅ প্রসেস করা ডেটা সংরক্ষিত আছে</h4>
          <p>মোট আইটেম: {processedData.items.length}টি</p>
          <p>মোট Amount: {processedData.grandTotal.toFixed(2)}</p>
          <button className="btn btn-secondary" onClick={clearData} style={{ marginTop: '10px' }}>
            ডেটা সাফ করুন
          </button>
        </div>
      )}
      
      <div className="form-group">
        <label>এক্সেল ফাইল নির্বাচন করুন (.xlsx, .xls, .csv):</label>
        <input 
          type="file" 
          accept=".xlsx, .xls, .csv" 
          onChange={handleFileChange}
        />
      </div>
      {selectedFile && (
        <div>
          <p>নির্বাচিত ফাইল: {selectedFile.name}</p>
          <p>ফাইলের সাইজ: {(selectedFile.size / 1024).toFixed(2)} KB</p>
        </div>
      )}
      <button 
        className="btn btn-primary" 
        onClick={handleUpload}
        disabled={!selectedFile || uploading}
        style={{ marginRight: '10px' }}
      >
        {uploading ? 'প্রসেস হচ্ছে...' : 'ফাইল প্রসেস করুন'}
      </button>
      
      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '5px' }}>
        <h4>ফাইল format নির্দেশিকা:</h4>
        <ul>
          <li>কলাম A: NO</li>
          <li>কলাম B: AWB NO</li>
          <li>কলাম C: SHIPPER</li>
          <li>কলাম D: SHIPPER ADDRESS</li>
          <li>কলাম E: CONSIGNEE (গ্রাহকের নাম)</li>
          <li>কলাম F: DEST</li>
          <li>কলাম G: CNEE ADDRESS</li>
          <li>কলাম H: NOP</li>
          <li>কলাম I: WT</li>
          <li>কলাম J: DSCT (পণ্যের বিবরণ)</li>
          <li>কলাম K: COD</li>
          <li>কলাম L: VAL (মূল্য)</li>
          <li>কলাম M: BIN/VAT</li>
        </ul>
      </div>
    </div>
  );
};

export default FileUpload;