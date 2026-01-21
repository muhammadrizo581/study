import { Test, TestingModule } from '@nestjs/testing';
import { MailaslkfnadfService } from './mailaslkfnadf.service';

describe('MailaslkfnadfService', () => {
  let service: MailaslkfnadfService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MailaslkfnadfService],
    }).compile();

    service = module.get<MailaslkfnadfService>(MailaslkfnadfService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
