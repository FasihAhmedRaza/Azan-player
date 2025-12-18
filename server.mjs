import express from 'express';
import Alexa, { SkillBuilders } from 'ask-sdk-core';
import morgan from 'morgan';
import { ExpressAdapter } from 'ask-sdk-express-adapter';

const app = express();
app.use(morgan('dev'));
const PORT = process.env.PORT || 3000;

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    handle(handlerInput) {
        const speakOutput = 'Welcome to the Azan Skill. I can play the Azan for you. Just say, play Azan.';
        return handlerInput.responseBuilder
            .speak(speakOutput)
            .reprompt(speakOutput)
            .getResponse();
    }
};


const PlayAzanIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && Alexa.getIntentName(handlerInput.requestEnvelope) === 'PlayAzanIntent';
    },
    handle(handlerInput) {
        const speakOutput = 'Playing Azan.';
        // Azan audio from Archive.org (Adhan Notifications collection)
        const azanAudioUrl = 'https://archive.org/download/AdhanNotifications/Adhan.mp3';

        return handlerInput.responseBuilder
            .speak(speakOutput)
            .addAudioPlayerPlayDirective('REPLACE_ALL', azanAudioUrl, 'azan-token', 0)
            .getResponse();
    }
};

const PlaybackNearlyFinishedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackNearlyFinished';
    },
    handle(handlerInput) {
        // Dua audio from Archive.org (Adhan Notifications collection)
        const duaAudioUrl = 'https://archive.org/download/AdhanNotifications/Dua_after_Adhan.mp3';

        // Enqueue the Dua to play right after Azan
        return handlerInput.responseBuilder
            .addAudioPlayerPlayDirective('ENQUEUE', duaAudioUrl, 'dua-token', 0, 'azan-token')
            .getResponse();
    }
};

const AudioPlayerEventHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope).startsWith('AudioPlayer.');
    },
    handle(handlerInput) {
        // Handle other AudioPlayer events like PlaybackStarted, PlaybackFinished, etc. if needed
        return handlerInput.responseBuilder.getResponse();
    }
};

const CancelAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest'
            && (Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.CancelIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StopIntent'
                || Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.PauseIntent');
    },
    handle(handlerInput) {
        const speakOutput = 'Goodbye!';
        return handlerInput.responseBuilder
            .speak(speakOutput)
            .addAudioPlayerStopDirective()
            .getResponse();
    }
};

const ErrorHandler = {
    canHandle() {
        return true;
    },
    handle(handlerInput, error) {
        const speakOutput = 'Sorry, I had trouble doing what you asked. Please try again.';
        console.log(`~~~~ Error handled: ${JSON.stringify(error)}`);

        return handlerInput.responseBuilder
            .speak(speakOutput)
            .reprompt(speakOutput)
            .getResponse();
    }
};

const SkillBuilder = SkillBuilders.custom()
    .addRequestHandlers(
        LaunchRequestHandler,
        PlayAzanIntentHandler,
        PlaybackNearlyFinishedHandler,
        CancelAndStopIntentHandler,
        AudioPlayerEventHandler
    )
    .addErrorHandlers(
        ErrorHandler
    );

const skill = SkillBuilder.create();
const adapter = new ExpressAdapter(skill, false, false);

app.post('/alexa', adapter.getRequestHandlers());

app.use(express.json());

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});