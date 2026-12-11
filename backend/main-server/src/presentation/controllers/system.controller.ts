import { Request, Response } from "express";
import { IRoomRegistry } from "../../application/ports/room-registry.port";
import { IceConfigService } from "../../application/services/iceConfig.service";

export class SystemController {
  constructor(
    private readonly roomRegistry: IRoomRegistry,
    private readonly iceConfigService: IceConfigService,
  ) {}

  health = (_req: Request, res: Response): void => {
    res.status(200).json({
      status: "OK",
      service: "aerodrop-signaling",
    });
  };

  getIceConfig = (_req: Request, res: Response): void => {
    res.status(200).json(this.iceConfigService.getIceConfig());
  };

  getRoomStats = (_req: Request, res: Response): void => {
    res.status(200).json(this.roomRegistry.getStats());
  };
}
