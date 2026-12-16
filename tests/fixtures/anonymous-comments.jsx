import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {ConfessionsView} from '../../src/components/ConfessionsView';
import {ToastProvider} from '../../src/components/system/Toast';
const isAdmin=new URLSearchParams(location.search).has('admin');
// Comment moderation is founder-only in ConfessionsView; faculty/admin roles must not see it.
const user={uid:'fixture-user',fullName:'Fixture User',role:isAdmin?'founder':'student',status:'approved',level:'200',department:'Test',blockedUsers:[]};
const posts=[{id:'00000000-0000-4000-8000-000000000010',category:'Confession',text:'Synthetic post',status:'approved',upvoteCount:0,upvotedByMe:false}];
createRoot(document.getElementById('root')).render(<ToastProvider><ConfessionsView currentUser={user} confessions={posts} room="anonymous"/></ToastProvider>);
