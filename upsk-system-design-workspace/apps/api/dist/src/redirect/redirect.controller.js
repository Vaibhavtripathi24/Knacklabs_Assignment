"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedirectController = void 0;
const common_1 = require("@nestjs/common");
const links_service_1 = require("../links/links.service");
let RedirectController = class RedirectController {
    linksService;
    constructor(linksService) {
        this.linksService = linksService;
    }
    async redirect(code, res) {
        try {
            const link = await this.linksService.findByCode(code);
            if (!link) {
                return res.status(404).json({ statusCode: 404, message: 'Not found' });
            }
            if (link.expiresAt && link.expiresAt < new Date()) {
                return res.status(410).json({ statusCode: 410, message: 'Link expired' });
            }
            return res.redirect(302, link.longUrl);
        }
        catch {
            return res.status(404).json({ statusCode: 404, message: 'Not found' });
        }
    }
};
exports.RedirectController = RedirectController;
__decorate([
    (0, common_1.Get)(':code'),
    __param(0, (0, common_1.Param)('code')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], RedirectController.prototype, "redirect", null);
exports.RedirectController = RedirectController = __decorate([
    (0, common_1.Controller)('r'),
    __metadata("design:paramtypes", [links_service_1.LinksService])
], RedirectController);
//# sourceMappingURL=redirect.controller.js.map