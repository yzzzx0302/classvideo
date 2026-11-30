import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  CLIP_GROUP_MAX_CLIPS,
  CLIP_GROUP_NAME_MAX,
  Clip,
  ClipGroup,
  ClipGroupDetail,
  Question,
  normalizeClipGroupName,
  planAddClipToGroup,
} from '@cqa/shared';
import { store } from '../data/store';
import { ContextSegment, answerWithSegments, usableSegments } from '../services/llm.service';

function clipText(clip: Clip): string {
  return (clip.editedText ?? clip.text ?? '').trim();
}

function toSegments(clips: Clip[]): ContextSegment[] {
  return clips.map((clip) => ({
    clipId: clip.id,
    startSec: clip.actualStartSec ?? clip.startSec,
    endSec: clip.actualEndSec ?? clip.endSec,
    text: clipText(clip),
    status: clip.status,
    edited: Boolean(clip.editedText && clip.editedText.trim().length > 0),
  }));
}

@Controller('clip-groups')
export class ClipGroupsController {
  @Post()
  create(@Body() body: { courseId?: string; studentId?: string; name?: string }): ClipGroup {
    const courseId = String(body.courseId ?? '');
    if (!store.getCourse(courseId)) throw new NotFoundException('课程不存在');
    const name = normalizeClipGroupName(body.name);
    if (!name) throw new BadRequestException(`分组名称必填，且不超过 ${CLIP_GROUP_NAME_MAX} 个字`);
    const group: ClipGroup = {
      id: randomUUID(),
      courseId,
      studentId: String(body.studentId ?? 'anonymous'),
      name,
      clipIds: [],
      createdAt: new Date().toISOString(),
    };
    return store.addClipGroup(group);
  }

  @Get()
  list(@Query('courseId') courseId: string): ClipGroup[] {
    return store.getClipGroupsByCourse(String(courseId ?? ''));
  }

  @Get(':id')
  detail(@Param('id') id: string): ClipGroupDetail {
    const group = store.getClipGroup(id);
    if (!group) throw new NotFoundException('分组不存在');
    const clips = store.getClipsByIds(group.clipIds).sort((a, b) => a.startSec - b.startSec);
    return { group, clips };
  }

  @Patch(':id')
  rename(@Param('id') id: string, @Body() body: { name?: string }): ClipGroup {
    const group = store.getClipGroup(id);
    if (!group) throw new NotFoundException('分组不存在');
    const name = normalizeClipGroupName(body.name);
    if (!name) throw new BadRequestException(`分组名称必填，且不超过 ${CLIP_GROUP_NAME_MAX} 个字`);
    return store.updateClipGroup(id, { name }) ?? group;
  }

  @Delete(':id')
  remove(@Param('id') id: string): { deleted: boolean } {
    return { deleted: store.removeClipGroup(id) };
  }

  @Post(':id/clips')
  addClip(@Param('id') id: string, @Body() body: { clipId?: string }): ClipGroupDetail {
    const group = store.getClipGroup(id);
    if (!group) throw new NotFoundException('分组不存在');
    const clipId = String(body.clipId ?? '');
    if (!store.getClip(clipId)) throw new NotFoundException('片段不存在');

    const plan = planAddClipToGroup(group.clipIds, clipId);
    if (plan.outcome === 'full') {
      throw new BadRequestException(`一个分组最多 ${CLIP_GROUP_MAX_CLIPS} 个片段，请先移除一个`);
    }
    const updated = plan.outcome === 'duplicated' ? group : (store.addClipToGroup(id, clipId) ?? group);
    return { group: updated, clips: store.getClipsByIds(updated.clipIds).sort((a, b) => a.startSec - b.startSec) };
  }

  @Delete(':id/clips/:clipId')
  removeClip(@Param('id') id: string, @Param('clipId') clipId: string): ClipGroupDetail {
    const group = store.getClipGroup(id);
    if (!group) throw new NotFoundException('分组不存在');
    const updated = store.removeClipFromGroup(id, clipId) ?? group;
    return { group: updated, clips: store.getClipsByIds(updated.clipIds).sort((a, b) => a.startSec - b.startSec) };
  }

  @Post(':id/questions')
  async ask(@Param('id') id: string, @Body() body: { text?: string; studentId?: string }) {
    const group = store.getClipGroup(id);
    if (!group) throw new NotFoundException('分组不存在');
    const clips = store.getClipsByIds(group.clipIds).sort((a, b) => a.startSec - b.startSec);
    const question: Question = {
      id: randomUUID(),
      markId: clips[0]?.markId ?? '',
      clipGroupId: group.id,
      studentId: String(body.studentId ?? group.studentId),
      text: String(body.text ?? ''),
      createdAt: new Date().toISOString(),
    };
    store.addQuestion(question);

    const segments = toSegments(clips);
    const course = store.getCourse(group.courseId);
    const answer = await answerWithSegments(question, segments, course?.transcript);
    store.addAnswer(answer);

    return {
      question,
      answer,
      recognizedCount: usableSegments(segments).length,
      totalCount: clips.length,
    };
  }
}
