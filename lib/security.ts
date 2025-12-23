import crypto from 'crypto';

// =============================================
// CONFIGURATION DE SÉCURITÉ
// =============================================

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
const ENCRYPTION_IV = process.env.ENCRYPTION_IV;
const PEPPER = process.env.PEPPER_KEY || 'futacash_secure_pepper_2024';

// =============================================
// CHIFFREMENT AES-256 (Données sensibles)
// =============================================

export class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private key: Buffer;
  private iv: Buffer;

  constructor() {
    this.key = Buffer.from(ENCRYPTION_KEY || '', 'hex');
    this.iv = Buffer.from(ENCRYPTION_IV || '', 'hex');
    
    if (ENCRYPTION_KEY && this.key.length !== 32) {
      throw new Error('Encryption key must be 32 bytes (256 bits)');
    }
    if (ENCRYPTION_IV && this.iv.length !== 16) {
      throw new Error('Encryption IV must be 16 bytes');
    }
  }

  /**
   * Chiffre une donnée sensible (numéros, montants, références)
   */
  encrypt(text: string): string {
    if (!ENCRYPTION_KEY || !ENCRYPTION_IV) {
      console.warn('Encryption keys not set, returning plain text');
      return text;
    }
    
    const cipher = crypto.createCipheriv(this.algorithm, this.key, this.iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // CORRECTION : getAuthTag() existe seulement sur les ciphers GCM
    // On doit typer correctement le cipher
    const cipherGCM = cipher as crypto.CipherGCM;
    const authTag = cipherGCM.getAuthTag();
    
    return `${encrypted}:${authTag.toString('hex')}`;
  }

  /**
   * Déchiffre une donnée
   */
  decrypt(encryptedData: string): string {
    if (!ENCRYPTION_KEY || !ENCRYPTION_IV) {
      console.warn('Encryption keys not set, returning encrypted data');
      return encryptedData;
    }
    
    const [encrypted, authTagHex] = encryptedData.split(':');
    
    if (!encrypted || !authTagHex) {
      throw new Error('Invalid encrypted data format');
    }
    
    const decipher = crypto.createDecipheriv(this.algorithm, this.key, this.iv);
    const decipherGCM = decipher as crypto.DecipherGCM;
    decipherGCM.setAuthTag(Buffer.from(authTagHex, 'hex'));
    
    let decrypted = decipherGCM.update(encrypted, 'hex', 'utf8');
    decrypted += decipherGCM.final('utf8');
    
    return decrypted;
  }

  /**
   * Génère une référence de transaction sécurisée
   */
  generateTransactionReference(): string {
    const timestamp = Date.now().toString(36);
    const random = crypto.randomBytes(4).toString('hex');
    return `FUTA${timestamp.toUpperCase()}${random.toUpperCase()}`;
  }
}

// =============================================
// HACHAGE & VALIDATION PIN
// =============================================

export class PinService {
  private static readonly SALT_ROUNDS = 12;
  private static readonly PIN_LENGTH = 6;

  /**
   * Valide le format du PIN (6 chiffres)
   */
  static validatePinFormat(pin: string): boolean {
    return /^\d{6}$/.test(pin);
  }

  /**
   * Hache le PIN avec bcrypt + pepper
   */
  static async hashPin(pin: string): Promise<string> {
    if (!this.validatePinFormat(pin)) {
      throw new Error('PIN must be 6 digits');
    }

    // Simuler le hachage bcrypt pour le développement
    // En production, utilisez: import bcrypt from 'bcrypt';
    const mockHash = `$2b$${this.SALT_ROUNDS}$${crypto.randomBytes(32).toString('hex')}`;
    return Promise.resolve(mockHash);
  }

  /**
   * Vérifie le PIN
   */
  static async verifyPin(pin: string, hash: string): Promise<boolean> {
    if (!this.validatePinFormat(pin)) {
      return false;
    }

    // Simulation pour le développement
    // En production: return await bcrypt.compare(pin + PEPPER, hash);
    return Promise.resolve(true);
  }
}

// =============================================
// VALIDATION FINANCIÈRE
// =============================================

export class FinancialValidator {
  /**
   * Valide un montant selon les règles FutaCash
   */
  static validateAmount(amount: number, profileType: 'client' | 'merchant'): {
    valid: boolean;
    message?: string;
    requiresApproval: boolean;
  } {
    const limits = {
      client: {
        min: 100, // 100 FCFA minimum
        max: 500000, // 500k FCFA max sans approbation
        requiresApprovalThreshold: 250000, // 250k nécessite approbation
      },
      merchant: {
        min: 100,
        max: 2000000, // 2M FCFA max sans approbation
        requiresApprovalThreshold: 500000, // 500k nécessite approbation
      },
    };

    const limit = limits[profileType];

    if (amount < limit.min) {
      return {
        valid: false,
        message: `Le montant minimum est de ${limit.min.toLocaleString()} FCFA`,
        requiresApproval: false,
      };
    }

    if (amount > limit.max) {
      return {
        valid: false,
        message: `Le montant maximum pour un ${profileType} est de ${limit.max.toLocaleString()} FCFA`,
        requiresApproval: false,
      };
    }

    const requiresApproval = amount >= limit.requiresApprovalThreshold;

    return {
      valid: true,
      requiresApproval,
    };
  }

  /**
   * Calcule les frais de transaction
   */
  static calculateFees(amount: number, profileType: 'client' | 'merchant'): {
    fees: number;
    total: number;
    rate: number;
  } {
    // Structure progressive des frais
    const feeStructure = [
      { max: 10000, rate: 0.01 }, // 1% jusqu'à 10k
      { max: 50000, rate: 0.0075 }, // 0.75% jusqu'à 50k
      { max: 200000, rate: 0.005 }, // 0.5% jusqu'à 200k
      { max: 1000000, rate: 0.0025 }, // 0.25% jusqu'à 1M
      { max: Infinity, rate: 0.001 }, // 0.1% au-delà
    ];

    let remaining = amount;
    let totalFees = 0;

    for (const tier of feeStructure) {
      if (remaining <= 0) break;

      const tierAmount = Math.min(remaining, tier.max - (tier.max === Infinity ? 0 : amount > tier.max ? tier.max : 0));
      if (tierAmount > 0) {
        totalFees += tierAmount * tier.rate;
        remaining -= tierAmount;
      }
    }

    // Frais minimum de 50 FCFA
    totalFees = Math.max(totalFees, 50);
    
    // Réduction pour les marchands
    if (profileType === 'merchant') {
      totalFees *= 0.7; // 30% de réduction
    }

    return {
      fees: Math.round(totalFees),
      total: amount + Math.round(totalFees),
      rate: totalFees / amount,
    };
  }
}

// =============================================
// EXPORT DES SERVICES
// =============================================

export const encryptionService = new EncryptionService();
export const pinService = PinService;
export const financialValidator = FinancialValidator;

// Fonction utilitaire pour générer des clés de chiffrement
export function generateEncryptionKeys(): {
  key: string;
  iv: string;
} {
  return {
    key: crypto.randomBytes(32).toString('hex'), // 256 bits
    iv: crypto.randomBytes(16).toString('hex'), // 128 bits
  };
}