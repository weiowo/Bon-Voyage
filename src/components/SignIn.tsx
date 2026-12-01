import React, { useState } from 'react';
import { Link } from '@/lib/router';
import Swal from 'sweetalert2';
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  setPersistence, browserSessionPersistence, updateProfile,
} from 'firebase/auth';
import {
  doc,
  setDoc,
} from 'firebase/firestore';
import { X } from 'lucide-react';
import tw from '@/lib/tw';
import { useI18n } from '@/lib/i18n';
import db, { app } from '../utils/firebase-init';

const SignInModalBackground = tw.div`
  w-full h-[100vh] fixed inset-[0] bg-overlay backdrop-blur-sm flex justify-center
  items-center z-[100] px-[16px]
`;

const ModalBox = tw.div`
  relative w-[420px] max-w-full rounded-[24px] border-holo shadow-card z-[200]
  px-[32px] py-[36px] max-mobile:px-[20px]
`;

const SignUpArea = tw.div<{ active?: boolean }>`
  w-full flex-col items-stretch gap-[12px]
  ${(p) => (p.active ? 'flex' : 'hidden')}
`;

const SignInSignUpTitle = tw.h2`
  m-0 mb-[8px] font-display text-[24px] font-bold text-foreground text-left
`;

const SignUpInOutButton = tw.button`
  h-[46px] mt-[4px] rounded-[12px] border-0 bg-holo text-white font-semibold text-[15px]
  cursor-pointer transition-all hover:shadow-glow
`;

const EmailPasswordInput = tw.input`
  h-[46px] rounded-[12px] border border-solid border-input bg-background px-[14px]
  text-[16px] text-foreground outline-none transition-shadow focus:border-primary
  focus:shadow-glow
`;

const GoToSignUpButton = tw.button`
  h-[40px] rounded-[12px] border-0 bg-transparent text-brand font-semibold text-[14px]
  cursor-pointer hover:bg-muted
`;

const CloseButton = tw.span`
  absolute top-[16px] right-[16px] inline-flex h-[34px] w-[34px] items-center justify-center
  rounded-full text-muted-foreground hover:bg-muted hover:text-foreground
`;

function SignIn() {
  const { t } = useI18n();
  const [userName, setUserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signInModal, setSignInModal] = useState(true);
  const [signUpModal, setSignUpModal] = useState(false);

  const auth = getAuth(app);

  const newUser = {
    user_id: '',
    email: '',
    name: '',
    owned_schedule_ids: [],
    owned_article_ids: [],
    loved_attraction_ids: [],
    loved_article_ids: [],
  };

  // sign up 之後就要create一個user到users collection
  // 預設圖片array，註冊後隨機給一張
  const defaultPhoto = [
    'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember2.png?alt=media&token=3f2c8df6-0218-4ef9-98ec-a78571c30454',
    'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember3.png?alt=media&token=4fe1a116-db4b-42d5-9d13-99e7ae0906c9',
    'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember4.png?alt=media&token=f27ddde3-30ef-4480-b89c-a1cca3679f88',
    'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember5.png?alt=media&token=1f30b87c-c96c-4b66-9ea2-6997ab6f6594',
    'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember6.png?alt=media&token=8addba16-c4a8-44c0-864a-1b8f59f2884e',
    'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember7.png?alt=media&token=94cba2ac-36f4-46c9-88d7-c66bf84fe64e',
  ];

  // 這裡存完後不用set到user的state，直接送到firestore、然後在app.js那邊會抓取是否有登入的狀況
  function signUp() {
    createUserWithEmailAndPassword(auth, email, password)
      .then(({ user: userData }) => {
        updateProfile(
          userData,
          {
            displayName: userName,
            photoURL: defaultPhoto[Math.floor(Math.random() * defaultPhoto.length)],
          },
        );
        Swal.fire({
          title: t('signUp.success'),
          text: t('signIn.successBody'),
          icon: 'success',
        });
        const createNewUserData = doc(db, 'users', userData.uid);
        setDoc(createNewUserData, ({
          ...newUser,
          user_id: userData.uid,
          email: userData.email,
          name: userName,
          photo_url: defaultPhoto[Math.floor(Math.random() * defaultPhoto.length)],
        }));
      })
      .catch((error) => {
        const errorMessage = error.message;
        Swal.fire({
          title: t('common.error'),
          text: errorMessage,
          icon: 'warning',
        });
      });
  }

  function signIn() {
    setPersistence(auth, browserSessionPersistence)
      .then(async () => {
        await signInWithEmailAndPassword(auth, email, password);
        // const userCredentialData = userCredential;
        Swal.fire({
          title: t('signIn.success'),
          text: t('signIn.successBody'),
          icon: 'success',
        });
      })
      .catch((error) => {
        const errorMessage = error.message;
        Swal.fire(errorMessage);
      });
  }

  return (
    <SignInModalBackground>
      <ModalBox>
        <Link to="/">
          <CloseButton aria-label={t('common.close')}><X className="size-[18px]" /></CloseButton>
        </Link>
        <SignUpArea active={signInModal}>
          <SignInSignUpTitle>{t('signIn.title')}</SignInSignUpTitle>
          <EmailPasswordInput required value={email} type="email" placeholder={t('signIn.email')} onChange={(e) => setEmail(e.target.value)} />
          <EmailPasswordInput required value={password} type="password" placeholder={t('signIn.password')} onChange={(e) => setPassword(e.target.value)} />
          <SignUpInOutButton onClick={() => { signIn(); setEmail(''); setPassword(''); setUserName(''); }} type="button">{t('signIn.submit')}</SignUpInOutButton>
          <GoToSignUpButton type="button" onClick={() => { setSignInModal(false); setSignUpModal(true); }}>{t('signIn.toSignUp')}</GoToSignUpButton>
        </SignUpArea>
        <SignUpArea active={signUpModal}>
          <SignInSignUpTitle>{t('signUp.title')}</SignInSignUpTitle>
          <EmailPasswordInput required value={userName} type="text" placeholder={t('signIn.name')} onChange={(e) => setUserName(e.target.value)} />
          <EmailPasswordInput required value={email} type="email" placeholder={t('signIn.email')} onChange={(e) => setEmail(e.target.value)} />
          <EmailPasswordInput required value={password} type="password" placeholder={t('signIn.password')} onChange={(e) => setPassword(e.target.value)} />
          <SignUpInOutButton onClick={() => { signUp(); setEmail(''); setPassword(''); setUserName(''); }} type="button">{t('signUp.submit')}</SignUpInOutButton>
          <GoToSignUpButton type="button" onClick={() => { setSignInModal(true); setSignUpModal(false); }}>{t('signUp.toSignIn')}</GoToSignUpButton>
        </SignUpArea>
      </ModalBox>
    </SignInModalBackground>
  );
}

export default SignIn;
