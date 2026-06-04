const CryptoJS = require('crypto-js');

class SelcomClient {
  constructor() {
    this.baseUrl = process.env.SELCOM_BASE_URL || 'https://apigw.selcommobile.com/v1';
    this.apiKey = process.env.SELCOM_API_KEY;
    this.apiSecret = process.env.SELCOM_API_SECRET;
    this.vendor = process.env.SELCOM_VENDOR;
  }

  getTimestamp() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  computeHeaders(jsonData) {
    const timestamp = this.getTimestamp();
    const signedFields = Object.keys(jsonData).join(',');

    // Create digest
    const digestStr = Object.values(jsonData).join('');
    const digest = CryptoJS.HmacSHA256(digestStr, this.apiSecret).toString(CryptoJS.enc.Base64);

    // Create authorization token
    const authStr = `${this.apiKey}:${timestamp}`;
    const authorization = Buffer.from(authStr).toString('base64');

    return {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Authorization': `SELCOM ${authorization}`,
      'Digest-Method': 'HS256',
      'Digest': digest,
      'Timestamp': timestamp,
      'Signed-Fields': signedFields,
    };
  }

  async makeRequest(endpoint, data, method = 'POST') {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = this.computeHeaders(data);

    const response = await fetch(url, {
      method,
      headers,
      body: JSON.stringify(data),
    });

    const result = await response.json();
    return result;
  }

  // Send money to mobile money wallet (Cashin)
  async sendToMobile({ transactionId, phone, amount, utilityCode = 'VMCASHIN' }) {
    const data = {
      transid: transactionId,
      utilitycode: utilityCode,
      utilityref: phone,
      amount: String(amount),
      vendor: this.vendor,
      msisdn: phone,
    };

    return this.makeRequest('/walletcashin/process', data);
  }

  // Create checkout order for receiving payment
  async createOrder({ orderId, phone, amount, buyerName, buyerEmail }) {
    const data = {
      vendor: this.vendor,
      order_id: orderId,
      buyer_email: buyerEmail || `${phone}@pesachat.co.tz`,
      buyer_name: buyerName || 'PesaChat User',
      buyer_phone: phone,
      amount: String(amount),
      currency: 'TZS',
      payment_methods: 'ALL',
      redirect_url: '',
      cancel_url: '',
      webhook: `${process.env.BASE_URL || 'http://localhost:3000'}/api/payments/webhook`,
      billing_firstname: buyerName || 'PesaChat',
      billing_lastname: 'User',
      billing_address_1: 'Dar es Salaam',
      billing_city: 'Dar es Salaam',
      billing_state_or_region: 'Dar es Salaam',
      billing_postcode_or_pobox: '00000',
      billing_country: 'TZ',
      billing_phone: phone,
      no_of_items: '1',
    };

    return this.makeRequest('/checkout/create-order-minimal', data);
  }

  // Check transaction status
  async checkStatus(orderId) {
    const data = {
      order_id: orderId,
    };

    return this.makeRequest('/checkout/order-status', data);
  }
}

module.exports = new SelcomClient();
