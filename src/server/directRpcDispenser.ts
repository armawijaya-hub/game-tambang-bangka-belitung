import { ethers } from 'ethers';
import TimahGameFaucetABI from '../../TimahGameFaucetABI.json';

// Konfigurasi RPC Server Game
const RPC_ENDPOINT = process.env.RPC_URL || process.env.SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';
const FAUCET_PRIVATE_KEY = process.env.FAUCET_PRIVATE_KEY || 'ecf44381497b4b19b0598cbda4e6aacb23991a249cbe47da6f2129ce1ab9c14c';
const TIMAH_CONTRACT_ADDRESS = process.env.TIMAH_CONTRACT_ADDRESS || '0xb25718121eE25652B298c80951D055f71070E85d';

const provider = new ethers.JsonRpcProvider(RPC_ENDPOINT);
const formattedKey = FAUCET_PRIVATE_KEY.startsWith('0x') ? FAUCET_PRIVATE_KEY : `0x${FAUCET_PRIVATE_KEY}`;
const dispenserWallet = new ethers.Wallet(formattedKey, provider);
const faucetContract = new ethers.Contract(TIMAH_CONTRACT_ADDRESS, TimahGameFaucetABI, dispenserWallet);

/**
 * Eksekusi pengiriman reward game langsung ke wallet pemain menggunakan Direct RPC (Gasless bagi pemain)
 */
export async function directRpcDispenseReward(
  playerAddress: string,
  tokenAmount: number, // Jumlah TiN yang dihitung dari skor game
  gameSessionId: string
) {
  try {
    console.log(`[Direct RPC] Mengirim ${tokenAmount} TiN ke ${playerAddress} (Sesi: ${gameSessionId})...`);

    // Konversi amount ke unit 18 desimal
    const parsedAmount = ethers.parseUnits(tokenAmount.toString(), 18);
    
    // Hash sessionId menjadi bytes32
    const sessionHash = ethers.keccak256(ethers.toUtf8Bytes(gameSessionId || `session_${Date.now()}`));

    // Kirim transaksi Direct RPC langsung ke smart contract Faucet
    const tx = await faucetContract.directRpcDispense(
      playerAddress,
      parsedAmount,
      sessionHash,
      {
        gasLimit: 250000n
      }
    );

    console.log(`[Direct RPC] Tx Terkirim: ${tx.hash}. Menunggu konfirmasi...`);
    const receipt = await tx.wait(1);

    return {
      success: true,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
    };
  } catch (error: any) {
    console.error('[Direct RPC Error]:', error?.reason || error?.message);
    throw error;
  }
}
