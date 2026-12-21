const { generatePersonalCode } = require('../utils/codeGenerator');
const Personal = require('../models/Personal');
const PersonalCode = require('../models/PersonalCode');

class CodeService {
  /**
   * Gerar um código que ainda não foi usado (ativo ou no histórico)
   * @returns {Promise<string>}
   */
  static async generateUniqueCode() {
    let code;
    let taken = true;

    while (taken) {
      code = generatePersonalCode();
      taken = (await Personal.codeExists(code)) || (await PersonalCode.codeExists(code));
    }

    return code;
  }
}

module.exports = CodeService;
