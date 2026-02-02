// src/services/productService.ts
import { ethers } from 'ethers';
import ChanNongABI from '../abis/ChanNong.json';
import { CONTRACT_ADDRESS, RPC_URL } from '../abis/contractConfig';

export interface ProductInput {
  productId: number;
  name: string;
  origin: string;
  qualityStandard: string;
  inspectionResult: string;
  productionDate: string;
  expiryDate: string;
}

export interface ProductOutput {
  id: number;
  name: string;
  origin: string;
  qualityStandard: string;
  inspectionResult: string;
  productionDate: string;
  expiryDate: string;
  producer: string;
  exists: boolean;
}

const productService = {
  // --- HÀM GHI (Cần Ví - Write) ---
  add: async (data: ProductInput): Promise<{ txHash: string }> => {
    try {
      // 1. Kiểm tra ví
      const { ethereum } = window as any;
      if (!ethereum) throw new Error("Vui lòng cài đặt ví MetaMask để thực hiện thao tác này!");

      // 2. Kết nối ví
      const provider = new ethers.BrowserProvider(ethereum);
      const signer = await provider.getSigner();

      // 3. Tạo Contract instance với Signer
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ChanNongABI.abi, signer);
      
      console.log("📡 Đang gửi dữ liệu...", data);
      
      // 4. Gọi hàm
      const tx = await contract.addProduct(
        data.productId, data.name, data.origin, data.qualityStandard,
        data.inspectionResult, data.productionDate, data.expiryDate
      );
      
      await tx.wait(); 
      return { txHash: tx.hash };
    } catch (error: any) {
      console.error("Lỗi Blockchain (Ghi):", error);
      throw new Error(error.reason || error.message || "Giao dịch thất bại");
    }
  },

  // --- HÀM ĐỌC (Không cần Ví - Read Only) ---
  get: async (id: number): Promise<ProductOutput> => {
    try {
      // 1. LUÔN LUÔN dùng RPC Công cộng để đọc
      // Điều này giúp người dùng không cần ví, hoặc ví đang sai mạng vẫn đọc được
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      
      // 2. Tạo Contract instance với Provider (chỉ đọc)
      const contract = new ethers.Contract(CONTRACT_ADDRESS, ChanNongABI.abi, provider);
      
      console.log(`🔍 Đang tra cứu ID ${id} qua RPC: ${RPC_URL}`);
      
      // 3. Gọi hàm
      const result = await contract.getProduct(id);
      
      return {
        id: Number(result.id), 
        name: result.name, 
        origin: result.origin, 
        qualityStandard: result.qualityStandard,
        inspectionResult: result.inspectionResult, 
        productionDate: result.productionDate, 
        expiryDate: result.expiryDate, 
        producer: result.producer, 
        exists: result.exists
      };
    } catch (error: any) {
      // Log chi tiết lỗi ra Console (F12) để debug nếu cần
      console.error("Lỗi Blockchain (Đọc):", error);

      // Phân loại lỗi để báo người dùng
      if (error.code === 'CALL_EXCEPTION') {
        throw new Error("Sản phẩm không tồn tại trên hệ thống.");
      }
      if (error.code === 'NETWORK_ERROR' || error.message.includes("network")) {
        throw new Error("Lỗi kết nối mạng Cronos. Vui lòng thử lại sau!");
      }
      
      throw new Error("Không tìm thấy sản phẩm hoặc lỗi hệ thống.");
    }
  }
};

export default productService;