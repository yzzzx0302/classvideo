import { createRouter, createWebHashHistory } from 'vue-router';
import Home from './views/Home.vue';
import Record from './views/Record.vue';
import CourseDetail from './views/CourseDetail.vue';
import Clip from './views/Clip.vue';
import Group from './views/Group.vue';
import Qa from './views/Qa.vue';
import Mine from './views/Mine.vue';

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/record', name: 'record', component: Record },
    { path: '/course/:id', name: 'course', component: CourseDetail },
    { path: '/clip/:courseId/:markId', name: 'clip', component: Clip },
    { path: '/group/:courseId/:groupId', name: 'group', component: Group },
    { path: '/qa/:markId', name: 'qa', component: Qa },
    { path: '/mine', name: 'mine', component: Mine },
  ],
});
