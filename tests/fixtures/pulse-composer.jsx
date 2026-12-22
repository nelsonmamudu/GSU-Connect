import React from 'react';
import {createRoot} from 'react-dom/client';
import '../../src/index.css';
import {ConfessionsView} from '../../src/components/ConfessionsView';
import {ToastProvider} from '../../src/components/system/Toast';
// room=all is the For you tab, where one draft can switch between named and anonymous.
const room=new URLSearchParams(location.search).get('room')||'all';
const user={uid:'00000000-0000-4000-8000-000000000012',fullName:'Fixture User',role:'student',status:'approved',level:'200',department:'Test',blockedUsers:[]};
createRoot(document.getElementById('root')).render(<ToastProvider><ConfessionsView currentUser={user} confessions={[]} room={room}/></ToastProvider>);
